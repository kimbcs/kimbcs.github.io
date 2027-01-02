/* 화투 패 그림 — 48장 모두 실제 화투처럼 그린 일러스트(cards/{id}.webp)
 * 2027-01-02 6차(띠·달 구분 또렷하게): 홍단=선명한 빨강 · 초단=선명한 초록 · 청단=선명한 파랑, 띠 글씨는 54px 흰 글자+먹테. 2월=빨간 매화 · 3월=밝은 분홍 벚꽃 · 4월=짙은 보라 등나무로 색을 살려 64px에서도 갈리게 했다. 달 숫자 인장·광(光)·쌍피(2) 인장은 카드 그림 자체에도 박혀 있다.
 * 달 숫자 표식과 광(光)·쌍피(2) 표시는 위에 얹는 또렷한 SVG로 한 번 더 그린다(64px에서도 읽히도록 크기·대비를 올렸다).
 */
(function (global) {
  'use strict';

  function escAttr(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  /* 카드 위에 얹는 표식 — 240×360 좌표계(그림과 같은 2:3 비율) */
  function overlaySVG(ci) {
    var s = '<svg class="pk-ov" viewBox="0 0 240 360" aria-hidden="true" focusable="false">';
    var gid = 'hwpk_g_' + escAttr(ci.id);
    s += '<defs><radialGradient id="' + gid + '" cx="35%" cy="28%" r="85%">' +
      '<stop offset="0" stop-color="#FFF3BC"/><stop offset=".55" stop-color="#FFD45A"/><stop offset="1" stop-color="#E89C12"/>' +
      '</radialGradient></defs>';
    // 왼쪽 위: 달 숫자 (진홍 인장 + 금테 + 먹테 — 흰 종이 위에서도 또렷)
    var two = ci.m >= 10;
    s += '<circle cx="46" cy="47.8" r="31" fill="#1A0A08" fill-opacity=".32"/>' +
      '<circle cx="46" cy="44" r="31" fill="#A91417" stroke="#F4C44E" stroke-width="5.6"/>' +
      '<circle cx="46" cy="44" r="23" fill="none" stroke="#FFE7A8" stroke-opacity=".55" stroke-width="1.5"/>' +
      '<circle cx="46" cy="44" r="34" fill="none" stroke="#260806" stroke-width="2.8"/>' +
      '<text x="46" y="' + (two ? 55.2 : 59.5) + '" text-anchor="middle" font-size="' + (two ? 31 : 42) +
      '" font-weight="900" fill="#FFF8E6" font-family="\'Barlow Condensed\', Pretendard, sans-serif">' + ci.m + '</text>';
    // 오른쪽 위: 광(光) 또는 쌍피(2) — 금빛 인장
    if (ci.gwang) {
      s += '<circle cx="194" cy="47.8" r="31" fill="#1A0A08" fill-opacity=".32"/>' +
        '<circle cx="194" cy="44" r="31" fill="url(#' + gid + ')" stroke="#8E1116" stroke-width="5.6"/>' +
        '<circle cx="194" cy="44" r="34" fill="none" stroke="#260806" stroke-width="2.8"/>' +
        '<text x="194" y="59.5" text-anchor="middle" font-size="42" font-weight="900" fill="#6B0A0F" font-family="Hahmlet, \'Noto Serif CJK KR\', \'Noto Serif KR\', serif">光</text>';
    } else if (ci.ssang) {
      s += '<circle cx="194" cy="47.8" r="31" fill="#1A0A08" fill-opacity=".32"/>' +
        '<circle cx="194" cy="44" r="31" fill="url(#' + gid + ')" stroke="#8E1116" stroke-width="5.6"/>' +
        '<circle cx="194" cy="44" r="34" fill="none" stroke="#260806" stroke-width="2.8"/>' +
        '<text x="194" y="59" text-anchor="middle" font-size="44" font-weight="900" fill="#6B0A0F" font-family="\'Barlow Condensed\', Pretendard, sans-serif">2</text>';
    }
    s += '</svg>';
    return s;
  }

  function cardHTML(id, cls) {
    var ci = global.Hwatu.cardInfo(id);
    var label = ci.m + '월 ' + ci.monthName + ' ' + ci.kindName;
    return '<span class="pk' + (cls ? ' ' + cls : '') + '">' +
      '<img class="pk-img" src="cards/' + escAttr(id) + '.webp" width="240" height="360" alt="' + escAttr(label) + '" draggable="false" decoding="async">' +
      overlaySVG(ci) + '</span>';
  }

  /* 뒤집힌 패(패 뒷면) — 패산·상대 손패 표시용 (참고 사진의 짙은 빨간 뒷면) */
  function cardBackSVG(cls) {
    var pat = '';
    for (var i = -2; i < 7; i++) {
      pat += '<line x1="' + (i * 22) + '" y1="0" x2="' + (i * 22 + 60) + '" y2="180" stroke="#D9A441" stroke-opacity=".22" stroke-width="2"/>';
      pat += '<line x1="' + (i * 22 + 60) + '" y1="0" x2="' + (i * 22) + '" y2="180" stroke="#D9A441" stroke-opacity=".22" stroke-width="2"/>';
    }
    return '<svg class="' + (cls || 'pk bk') + '" viewBox="0 0 120 180" aria-hidden="true" preserveAspectRatio="xMidYMid meet">' +
      '<rect x="0.75" y="0.75" width="118.5" height="178.5" rx="8" fill="#B92E20" stroke="#3E0C08" stroke-width="1.5"/>' +
      '<rect x="4.5" y="4.5" width="111" height="171" rx="5" fill="#6E1418"/>' + pat +
      '<circle cx="60" cy="90" r="26" fill="#6E1418" stroke="#D9A441" stroke-width="2"/>' +
      '<circle cx="60" cy="90" r="18" fill="none" stroke="#D9A441" stroke-opacity=".75" stroke-width="1.2"/>' +
      '<path d="M60 76 C65 84 66 90 60 99 C54 90 55 84 60 76 Z" fill="#D9A441"/>' +
      '<path d="M60 104 C55 96 54 90 60 81 C66 90 65 96 60 104 Z" fill="#D9A441" opacity=".7"/>' +
      '<rect x="4.5" y="4.5" width="111" height="171" rx="5" fill="none" stroke="#D9A441" stroke-opacity=".6" stroke-width="1.4"/></svg>';
  }

  global.HwatuCards = { svg: cardHTML, back: cardBackSVG };
})(typeof window !== 'undefined' ? window : globalThis);
