type Point = [number, number];
type Curve = [Point, Point, Point];
type Seam = [Point, Point, ...Curve[]];
type Rails = [outer: string, inner: string];

export const PORTRAIT = '(max-width: 1100px) and (max-aspect-ratio: 6/5)';

// The first two points in each seam mark its outer and inner ends. Optional Béziers
// follow the joints already in the photograph, or give the bronze panels matching tabs.
function joint(outer: Point, inner: Point, depth: number): Seam {
  const dx = inner[0] - outer[0], dy = inner[1] - outer[1];
  const at = (t: number, offset = 0): Point => [
    outer[0] + dx * t - dy * offset * depth,
    outer[1] + dy * t + dx * offset * depth,
  ];
  return [outer, inner,
    [at(.18), at(.34), at(.36)],
    [at(.47), at(.38, .39), at(.38, .69)],
    [at(.38, 1.1), at(.62, 1.1), at(.62, .69)],
    [at(.62, .39), at(.53), at(.64)],
    [at(.70), at(.82), inner],
  ];
}

function trace([outer, inner, ...curves]: Seam, reverse: boolean) {
  if (!curves.length) return `L${(reverse ? outer : inner).join(' ')}`;
  if (!reverse) return curves.map(curve => `C${curve.flat().join(' ')}`).join(' ');
  return curves.map(([a, b], i) => {
    const end = i ? curves[i - 1][2] : outer;
    return `C${[b, a, end].flat().join(' ')}`;
  }).reverse().join(' ');
}

function band(seams: Seam[], rails: Rails[], tilts: number[]) {
  return rails.map(([outer, inner], i) => ({
    path: `M${seams[i][0].join(' ')} ${outer} ${trace(seams[i + 1], false)} ${inner} ${trace(seams[i], true)} Z`,
    // The four seam endpoints give a stable rotation pivot for the curved panels.
    pivot: [0, 1].map(axis => (seams[i][0][axis] + seams[i][1][axis] + seams[i + 1][0][axis] + seams[i + 1][1][axis]) / 4),
    tilt: tilts[i],
  }));
}

const desktopCrown: Seam = [[1291, 365], [1352, 561],
  [[1294, 385], [1294, 401], [1292, 407]], [[1287, 422], [1276, 406], [1264, 409]],
  [[1234, 412], [1230, 456], [1264, 463]], [[1278, 467], [1288, 444], [1292, 455]],
  [[1294, 467], [1291, 482], [1292, 491]], [[1310, 514], [1337, 531], [1352, 561]],
];
const mobileCrown: Seam = [[265, 685], [290, 790],
  [[266, 689], [266, 699], [266, 703]], [[262, 712], [256, 705], [250, 705]],
  [[236, 706], [233, 728], [249, 732]], [[256, 734], [262, 722], [265, 729]],
  [[267, 735], [266, 745], [267, 751]], [[271, 761], [282, 773], [290, 790]],
];

/**
 * The opening picture: the finished sign pulled apart from the ground up, every piece still
 * next to its own place. The higher a piece belongs, the further it is lifted, so nothing
 * sinks into the plaza. The pieces then land from the lowest to the highest.
 */
function explode(pieces: ReturnType<typeof band>, {ground, middle, rings, lift, rise, part, open}: {
  ground: number; middle: number; rings: [number, number];
  lift: number; // every piece leaves the ground by this much
  rise: number; // and by this share of its height
  part: number; // how far the two rings move apart
  open: number; // how far each ring opens sideways
}) {
  const order = [...pieces].sort((a, b) => b.pivot[1] - a.pivot[1]);
  return pieces.map((piece, index) => {
    // The sixth and seventh pieces are the band that crosses from one ring to the other.
    const ring = index < 6 ? rings[0] : index > 6 ? rings[1] : piece.pivot[0];
    const start = .03 + order.indexOf(piece) * .049;
    return {
      ...piece,
      pose: {
        x: (piece.pivot[0] - middle) * part + (piece.pivot[0] - ring) * open,
        y: -(ground - piece.pivot[1]) * rise - lift,
        angle: piece.tilt * 1.5, scale: .86, start, finish: start + .29,
      },
    };
  });
}

// The edge of the sky and the trees in front of the lower left panel, for the repair behind it.
const desktopLeftEdgeAboveTrees = 'C1009 826 1026 851 1047 865 L1057 881 L1071 887 L1080 906';

const desktopLeft = band([
  desktopCrown,
  [[1054, 514], [1213, 628],
    [[1064, 522], [1085, 527], [1079, 538]], [[1072, 546], [1060, 550], [1061, 567]],
    [[1060, 590], [1086, 601], [1098, 579]], [[1106, 568], [1104, 546], [1118, 555]],
    [[1141, 569], [1183, 600], [1213, 628]]],
  [[998, 775], [1164, 762],
    [[1012, 773], [1028, 761], [1033, 770]], [[1042, 777], [1030, 795], [1045, 806]],
    [[1066, 826], [1092, 798], [1077, 774]], [[1070, 762], [1066, 758], [1080, 753]],
    [[1090, 750], [1100, 747], [1110, 748]], [[1127, 753], [1145, 761], [1164, 762]]],
  [[1157, 991], [1257, 892],
    [[1165, 975], [1171, 947], [1181, 950]], [[1196, 954], [1202, 984], [1225, 969]],
    [[1249, 952], [1233, 922], [1211, 921]], [[1182, 925], [1197, 902], [1201, 885]],
    [[1218, 889], [1240, 893], [1257, 892]]],
  [[1419, 997], [1375, 885],
    [[1410, 978], [1398, 955], [1409, 951]], [[1422, 945], [1442, 954], [1452, 933]],
    [[1468, 898], [1420, 885], [1404, 909]], [[1386, 932], [1385, 905], [1375, 885]]],
  [[1589, 861], [1497, 745]],
], [
  ['C1192 378 1116 429 1054 514', 'C1250 592 1293 565 1352 561'],
  ['C1009 586 982 682 998 775', 'C1158 740 1187 668 1213 628'],
  ['C1010 848 1070 935 1157 991', 'C1210 874 1181 825 1164 762'],
  ['C1220 1029 1328 1021 1419 997', 'C1339 896 1287 899 1257 892'],
  ['C1495 970 1551 924 1589 861', 'C1474 810 1432 853 1375 885'],
], [5, -4, 5, -4, 5]);

const desktopRight = band([
  desktopCrown,
  joint([1572, 484], [1474, 590], -.16),
  joint([1856, 830], [1766, 934], .16),
  joint([2102, 880], [2166, 1009], -.15),
  joint([2195, 661], [2413, 658], .14),
  joint([2133, 567], [2279, 394], -.13),
  [[1771, 648], [1704, 508], [[1784, 607], [1710, 558], [1704, 508]]],
], [
  ['C1396 360 1489 389 1572 484', 'C1437 572 1390 556 1352 561'],
  ['C1660 580 1775 755 1856 830', 'C1668 826 1580 712 1474 590'],
  ['C1907 887 2037 914 2102 880', 'C2016 1052 1868 1030 1766 934'],
  ['C2159 852 2227 747 2195 661', 'C2409 812 2314 962 2166 1009'],
  ['C2189 624 2154 586 2133 567', 'C2349 443 2404 535 2413 658'],
  ['C2101 535 2049 516 1999 517 C1936 517 1895 534 1862 554 C1816 584 1804 618 1771 648', 'C1821 323 2095 226 2279 394'],
], [-4, 5, -5, 4, -2, 2]);

const mobileLeft = band([
  mobileCrown,
  [[131, 757], [221, 826],
    [[136, 760], [148, 765], [146, 770]], [[143, 777], [135, 781], [137, 789]],
    [[142, 804], [161, 798], [164, 787]], [[167, 779], [168, 777], [175, 783]],
    [[183, 789], [187, 796], [192, 800]], [[198, 811], [209, 819], [221, 826]]],
  [[98, 899], [194, 893],
    [[105, 897], [116, 894], [118, 897]], [[121, 903], [117, 912], [126, 916]],
    [[137, 923], [149, 910], [142, 897]], [[137, 889], [138, 887], [147, 884]],
    [[156, 881], [179, 885], [194, 893]]],
  [[202, 1028], [247, 967],
    [[206, 1015], [207, 1003], [213, 1007]], [[223, 1015], [235, 1004], [228, 992]],
    [[220, 983], [203, 991], [207, 977]], [[209, 971], [212, 965], [214, 961]],
    [[224, 962], [233, 965], [247, 967]]],
  [[320, 1019], [304, 960],
    [[323, 1006], [318, 996], [323, 994]], [[331, 991], [343, 990], [345, 980]],
    [[347, 965], [328, 960], [321, 972]], [[315, 983], [311, 969], [304, 960]]],
  [[419, 949], [375, 884]],
], [
  ['C210 691 167 710 131 757', 'C240 801 268 790 290 790'],
  ['C102 791 85 846 98 899', 'C192 874 208 846 221 826'],
  ['C106 950 146 1002 202 1028', 'C226 959 201 929 194 893'],
  ['C235 1040 280 1037 320 1019', 'C286 970 268 973 247 967'],
  ['C359 1005 399 980 419 949', 'C360 917 333 949 304 960'],
], [5, -4, 5, -4, 5]);

const mobileRight = band([
  mobileCrown,
  joint([397, 748], [360, 807], -.15),
  joint([550, 929], [484, 965], .2),
  joint([658, 962], [681, 1027], -.14),
  joint([703, 852], [812, 848], .15),
  joint([670, 800], [754, 727], -.14),
  [[508, 849], [474, 767], [[515, 811], [478, 789], [474, 767]]],
], [
  ['C320 680 361 702 397 748', 'C334 796 310 787 290 790'],
  ['C466 826 516 893 550 929', 'C440 915 402 850 360 807'],
  ['C574 963 622 975 658 962', 'C597 1047 540 1030 484 965'],
  ['C691 940 724 900 703 852', 'C812 926 756 1007 681 1027'],
  ['C698 832 681 812 670 800', 'C786 755 807 796 812 848'],
  ['C651 786 631 781 608 781 C577 782 551 795 536 812 C523 824 514 839 508 849', 'C550 671 655 627 754 727'],
], [-4, 5, -5, 4, -2, 2]);

export const landscapeScene = {
  photo: '/assets/hero.webp', plate: '/assets/hero-backdrop-landscape.webp',
  width: 2560, height: 1440, plateOrigin: [959, 273] as const, 
  cladding: '/assets/hero-cladding-landscape.webp', front: '/assets/hero-front-landscape.webp', layerOrigin: [960, 280] as const,
  pieces: explode([...desktopLeft, ...desktopRight], {ground: 1012, middle: 1703, rings: [1320, 2060], lift: 18, rise: .24, part: .08, open: .2}),
  roofDetail: 'M1400 604 C1427 605 1454 610 1468 614 C1491 620 1506 644 1517 661 L1517 692 L1499 712 L1400 712 Z',
  leftForeground: `M935 775 H998 ${desktopLeftEdgeAboveTrees} C1046 916 987 921 935 921 Z`,
};

export const portraitScene = {
  photo: '/assets/hero-vertical.webp', plate: '/assets/hero-backdrop-portrait.webp',
  width: 900, height: 1592, plateOrigin: [77, 654] as const, 
  cladding: '/assets/hero-cladding-portrait.webp', front: '/assets/hero-front-portrait.webp', layerOrigin: [70, 640] as const,
  pieces: explode([...mobileLeft, ...mobileRight], {ground: 1030, middle: 452, rings: [270, 634], lift: 12, rise: .4, part: 0, open: .06}),
  roofDetail: 'M303 810 C319 811 334 815 344 821 C354 826 364 839 370 850 L374 873 L350 883 L303 876 Z',
  leftForeground: 'M69 912 H100 C105 930 113 947 127 960 C110 972 93 978 69 978 Z',
};
