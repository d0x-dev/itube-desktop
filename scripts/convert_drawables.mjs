import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const outDir = path.resolve('public/android-icons');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const list = execSync('git -C C:/projects/iTune ls-tree --name-only origin/main:app/src/main/res/drawable', { encoding: 'utf8' })
  .trim()
  .split(/\r?\n/);

console.log(`Found ${list.length} drawables in Android repo`);

function normalizeColor(fc) {
  if (!fc) return 'currentColor';
  if (fc === '@android:color/white' || fc === '@color/white') return 'currentColor';
  if (fc === '@android:color/black' || fc === '@color/black') return 'currentColor';
  if (fc.startsWith('@color/')) return 'currentColor';
  
  // Android hex can be #RGB, #ARGB, #RRGGBB, #AARRGGBB
  if (fc.startsWith('#')) {
    const hex = fc.slice(1);
    if (hex.length === 8) {
      const a = hex.slice(0, 2);
      const rgb = hex.slice(2);
      if (a.toLowerCase() === '00') return 'none';
      if (rgb.toLowerCase() === '000000' || rgb.toLowerCase() === 'ffffff' || rgb.toLowerCase() === 'e8eaed') {
        return 'currentColor';
      }
      return `#${rgb}`;
    }
    if (hex.length === 6) {
      if (hex.toLowerCase() === '000000' || hex.toLowerCase() === 'ffffff' || hex.toLowerCase() === 'e8eaed') {
        return 'currentColor';
      }
      return `#${hex}`;
    }
    if (hex.length === 4) {
      const a = hex[0];
      const rgb = hex.slice(1);
      if (a === '0') return 'none';
      return `#${rgb}`;
    }
  }
  return 'currentColor';
}

function parseVectorXml(xmlStr, fileName) {
  if (xmlStr.includes('<selector')) {
    console.log(`[Selector] ${fileName}`);
    return null;
  }
  
  const vwMatch = xmlStr.match(/android:viewportWidth="([0-9.]+)"/);
  const vhMatch = xmlStr.match(/android:viewportHeight="([0-9.]+)"/);
  const viewportWidth = vwMatch ? vwMatch[1] : '24';
  const viewportHeight = vhMatch ? vhMatch[1] : '24';

  const pathRegex = /<path\b([^>]*?)(?:\/>|>(.*?)<\/path>)/gs;
  let match;
  const paths = [];

  while ((match = pathRegex.exec(xmlStr)) !== null) {
    const attrs = match[1];
    const pathDataMatch = attrs.match(/android:pathData="([^"]+)"/);
    if (!pathDataMatch) continue;

    const pathData = pathDataMatch[1];
    const fillColorMatch = attrs.match(/android:fillColor="([^"]+)"/);
    const strokeColorMatch = attrs.match(/android:strokeColor="([^"]+)"/);
    const strokeWidthMatch = attrs.match(/android:strokeWidth="([^"]+)"/);
    const fillAlphaMatch = attrs.match(/android:fillAlpha="([^"]+)"/);

    let fill = fillColorMatch ? normalizeColor(fillColorMatch[1]) : 'currentColor';
    let stroke = strokeColorMatch ? normalizeColor(strokeColorMatch[1]) : undefined;

    paths.push({
      d: pathData,
      fill,
      stroke,
      strokeWidth: strokeWidthMatch ? strokeWidthMatch[1] : undefined,
      fillOpacity: fillAlphaMatch ? fillAlphaMatch[1] : undefined
    });
  }

  return {
    viewportWidth,
    viewportHeight,
    paths
  };
}

const iconsMap = {};

// Skip heavy pixelated raster traces for the JS bundle
const heavyIcons = new Set([
  'iTube', 'itube_dark', 'imusic', 'imusic_dark', 'ic_stat_music', 'ic_launcher_monochrome'
]);

for (const file of list) {
  if (!file.endsWith('.xml')) continue;
  try {
    const rawXml = execSync(`git -C C:/projects/iTune show origin/main:app/src/main/res/drawable/${file}`, { encoding: 'utf8' });
    const parsed = parseVectorXml(rawXml, file);
    if (!parsed || parsed.paths.length === 0) continue;

    const baseName = file.replace('.xml', '');
    
    // Always write SVG file to public/android-icons/
    const svgPaths = parsed.paths.map(p => {
      const f = p.fill === 'currentColor' || p.fill.startsWith('#') || p.fill === 'none' ? p.fill : 'currentColor';
      const strokeAttr = p.stroke ? ` stroke="${p.stroke}"` : '';
      const swAttr = p.strokeWidth ? ` stroke-width="${p.strokeWidth}"` : '';
      const opAttr = p.fillOpacity ? ` fill-opacity="${p.fillOpacity}"` : '';
      return `  <path d="${p.d}" fill="${f}"${strokeAttr}${swAttr}${opAttr} />`;
    }).join('\n');

    const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${parsed.viewportWidth} ${parsed.viewportHeight}" width="${parsed.viewportWidth}" height="${parsed.viewportHeight}">\n${svgPaths}\n</svg>\n`;
    fs.writeFileSync(path.join(outDir, `${baseName}.svg`), svgContent, 'utf8');

    // Only add to JS map if not a massive raster trace
    if (!heavyIcons.has(baseName) && parsed.paths.length < 50) {
      iconsMap[baseName] = parsed;
    }
  } catch (err) {
    console.error(`Error processing ${file}:`, err.message);
  }
}

console.log(`Saved ${list.length} SVGs in ${outDir}, included ${Object.keys(iconsMap).length} vector icons in bundle`);

// Generate JS module
let jsContent = `// Auto-generated icons from iTube Android vector drawables (app/src/main/res/drawable)
import React from 'react';

function createIcon(viewBox, paths) {
  return function SvgIcon({ size = 20, className = '', color = 'currentColor', ...props }) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={viewBox}
        width={size}
        height={size}
        className={className}
        fill={color}
        {...props}
      >
        {paths.map((p, idx) => (
          <path
            key={idx}
            d={p.d}
            fill={p.fill === 'none' ? 'none' : (p.fill === 'currentColor' ? color : p.fill)}
            stroke={p.stroke ? (p.stroke === 'currentColor' ? color : p.stroke) : undefined}
            strokeWidth={p.strokeWidth}
            fillOpacity={p.fillOpacity}
          />
        ))}
      </svg>
    );
  };
}

export const Drawables = {
`;

for (const [name, data] of Object.entries(iconsMap)) {
  const viewBox = `0 0 ${data.viewportWidth} ${data.viewportHeight}`;
  const pathsJson = JSON.stringify(data.paths);
  jsContent += `  '${name}': createIcon('${viewBox}', ${pathsJson}),\n`;
}

jsContent += `};\n\n`;

// Named exports for easy import throughout the desktop application
const friendlyExports = {
  // Likes & Dislikes
  ThumbUpOutline: 'yt_outline_experimental_thumb_up_vd_theme_24',
  ThumbUpFilled: 'yt_fill_experimental_thumb_up_vd_theme_24',
  ThumbDownOutline: 'yt_outline_experimental_thumb_down_vd_theme_24',
  ThumbDownFilled: 'yt_fill_experimental_thumb_down_vd_theme_24',
  
  // Actions
  ShareIcon: 'ic_share',
  CommentIcon: 'ic_comment',
  DownloadIcon: 'ic_download',
  MoreHorizIcon: 'more_horiz',
  MoreVertIcon: 'ic_more_vert',
  ArrowOutwardIcon: 'arrow_outward',
  SparklesIcon: 'ic_sparkles',
  
  // Player Controls
  PlayIcon: 'flow_play',
  PauseIcon: 'flow_pause',
  NextIcon: 'flow_next',
  PrevIcon: 'flow_previous',
  ReplayIcon: 'replay',
  RepeatIcon: 'repeat',
  RepeatOnIcon: 'repeat_on',
  RepeatOneIcon: 'repeat_one',
  RepeatOneOnIcon: 'repeat_one_on',
  ShuffleIcon: 'shuffle',
  ShuffleOnIcon: 'shuffle_on',
  VolumeUpIcon: 'volume_up',
  VolumeOffIcon: 'volume_off',
  QueueMusicIcon: 'queue_music',
  LyricsIcon: 'lyrics',
  GraphicEqIcon: 'graphic_eq',
  
  // Settings
  SettingsPlayerIcon: 'settings_player',
  SettingsShortsIcon: 'settings_shorts',
  SettingsCaptionsIcon: 'settings_captions',
  SettingsSponsorBlockIcon: 'settings_sponsorblock',
  SettingsAppearanceIcon: 'settings_appearance',
  SettingsEffectsIcon: 'settings_effects',
  SettingsInfoIcon: 'settings_info',

  // Brands
  YouTubeIcon: 'youtube',
  GoogleIcon: 'google',
  GithubIcon: 'github',
  FacebookIcon: 'facebook',
  InstagramIcon: 'instagram'
};

for (const [exportName, drawableName] of Object.entries(friendlyExports)) {
  if (iconsMap[drawableName]) {
    jsContent += `export const ${exportName} = Drawables['${drawableName}'];\n`;
  }
}

const outJsPath = path.resolve('src/components/common/AndroidIcons.jsx');
fs.mkdirSync(path.dirname(outJsPath), { recursive: true });
fs.writeFileSync(outJsPath, jsContent, 'utf8');
console.log('Successfully generated clean src/components/common/AndroidIcons.jsx');
