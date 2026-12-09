// 订阅客户端按钮前的图标：用 src/icons 里的 PNG（文件名见下面的对照表）。
// 想换某个图标：直接替换 src/icons 里对应的 png 文件，文件名保持不变。
const files = {
  'CLASH': 'clash', 'STASH': 'stash', 'SURGE': 'surge', 'SING-BOX': 'sing-box', 'LOON': 'loon',
  'QUANTUMULT X': 'quantumult-x', 'V2RAY': 'v2ray', 'V2RAYNG': 'v2rayng', 'NEKORAY': 'nekoray', 'SHADOWROCKET': 'shadowrocket',
};

export const clientIconCss = '<style id="cf-client-icons">.client-btn.cf-has-ico{display:inline-flex;align-items:center;justify-content:flex-start;gap:10px;padding-left:28px!important}.client-btn .cf-ico{width:22px;height:22px;border-radius:6px;object-fit:cover;flex:none}</style>';

// 给 class="client-btn" 的按钮加图标；按钮上已有的 emoji 会先去掉，找不到对应图标的按钮（如隐藏的家宽按钮）保持原样。
export function addClientIcons(html) {
  const out = html.replace(/(<button[^>]*class="client-btn"[^>]*>)([\s\S]*?)(<\/button>)/g, (all, head, label, tail) => {
    const text = label.replace(/<[^>]*>/g, '').replace(/^[\p{Extended_Pictographic}️‍\s]+/u, '').trim();
    const file = files[text.toUpperCase()];
    return file ? head.replace('class="client-btn"', 'class="client-btn cf-has-ico"') + '<img class="cf-ico" src="/icons/' + file + '.png" alt="" width="22" height="22"><span>' + text + '</span>' + tail : all;
  });
  return out.includes('cf-has-ico') ? out.replace('</head>', clientIconCss + '</head>') : out;
}
