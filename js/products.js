/*
  VALOUR — product catalogue
  --------------------------
  This file is the list of products the store shows.
  To add a product, copy one block { ... }, change the values, and save.
  (Later this list will come from the admin panel instead of this file.)

  Fields:
    id      unique short code, e.g. 'g5'
    name    product name shown on the card
    cat     wardrobe:   'gorp' (Gorpcore) | 'old' (Old Money) | 'street' (Street)
    gen     department: 'men' | 'women' | 'uni' (unisex) | 'acc' (accessory, for everyone)
    type    clothing type: 'tops' | 'jackets' | 'pants' | 'bottoms' | 'shoes' | 'accessories'
    price   price in tugrik (₮), numbers only
    badge   small label on the photo: 'New', 'Pre-order' or '' for none
    avail   'Ready stock' or 'Pre-order'
    sizes   list of sizes
    colors  list of [colour name, colour code]
    images  one image per colour, same order as colors
    desc    description shown in the product panel
*/

// Products shown in the "Featured" row on the home page, in this order (use the ids below).
var VALOUR_FEATURED = ['g1', 'o1', 's1', 'g3', 'o4', 's3'];

var VALOUR_TYPES = [
  ['tops', 'Tops', 'Tees · Hoodies · Knitwear'],
  ['jackets', 'Jackets', 'Shells · Puffers · Coats'],
  ['pants', 'Pants', 'Trousers · Cargo · Denim'],
  ['bottoms', 'Bottoms', 'Skirts · Shorts'],
  ['shoes', 'Shoes', 'Loafers · Sneakers · Boots'],
  ['accessories', 'Accessories', 'Bags · Hats · Small goods']
];

var VALOUR_PRODUCTS = (function () {
  var S = ['S', 'M', 'L', 'XL'], W = ['XS', 'S', 'M', 'L'], O = ['One size'];
  var img = function (k) { return ['images/products/' + k + '-1.svg', 'images/products/' + k + '-2.svg', 'images/products/' + k + '-3.svg']; };
  return [
    { id: 'g1', name: 'Alpine Shell Jacket', cat: 'gorp', gen: 'uni', type: 'jackets', price: 389000, badge: 'New', avail: 'Ready stock', sizes: S, colors: [['Graphite', '#2E3135'], ['Glacier', '#C6D0D3'], ['Moss', '#5F6651']], images: img('shell'), desc: 'Waterproof hooded shell with taped seams, laminated chest zips and adjustable cuffs. Cut roomy enough to layer over knitwear.' },
    { id: 'g2', name: 'Trail Cargo Pant', cat: 'gorp', gen: 'men', type: 'pants', price: 219000, badge: '', avail: 'Ready stock', sizes: S, colors: [['Olive', '#5A5D46'], ['Black', '#1E1E1E'], ['Stone', '#BEB6A4']], images: img('cargo'), desc: 'Ripstop cargo trouser with articulated knees, bellows pockets and cinch-cord hems.' },
    { id: 'g3', name: 'Cropped Down Puffer', cat: 'gorp', gen: 'women', type: 'jackets', price: 459000, badge: 'Pre-order', avail: 'Pre-order', sizes: W, colors: [['Black', '#1C1C1D'], ['Ice', '#DDE3E5'], ['Sand', '#CDBEA3']], images: img('puffer'), desc: 'Boxy cropped puffer with a high stand collar. Warm, light and easy to pack.' },
    { id: 'g4', name: 'Ripstop Sling Bag', cat: 'gorp', gen: 'acc', type: 'accessories', price: 129000, badge: '', avail: 'Ready stock', sizes: O, colors: [['Black', '#232323'], ['Sage', '#8C9784'], ['Signal', '#D96A2B']], images: img('sling'), desc: 'Hands-free sling with two zip compartments and a quick-release buckle.' },
    { id: 'o1', name: 'Cable Knit Crewneck', cat: 'old', gen: 'uni', type: 'tops', price: 249000, badge: 'New', avail: 'Ready stock', sizes: S, colors: [['Cream', '#EDE6D5'], ['Navy', '#26324A'], ['Bottle', '#2F4A3B']], images: img('cable'), desc: 'Heavy cable knit in a relaxed fit, finished with a ribbed collar, cuffs and hem.' },
    { id: 'o2', name: 'Pleated Wool Trouser', cat: 'old', gen: 'men', type: 'pants', price: 229000, badge: '', avail: 'Ready stock', sizes: S, colors: [['Charcoal', '#3B3C3F'], ['Taupe', '#8E8474'], ['Navy', '#283247']], images: img('trouser'), desc: 'Double-pleated wool-blend trouser with pressed creases and turn-ups.' },
    { id: 'o3', name: 'Pleated Midi Skirt', cat: 'old', gen: 'women', type: 'bottoms', price: 199000, badge: '', avail: 'Ready stock', sizes: W, colors: [['Camel', '#B8905F'], ['Cream', '#EAE3D2'], ['Black', '#1D1D1D']], images: img('skirt'), desc: 'Knife-pleated midi skirt that moves when you do.' },
    { id: 'o4', name: 'Penny Loafer', cat: 'old', gen: 'acc', type: 'shoes', price: 299000, badge: 'Pre-order', avail: 'Pre-order', sizes: ['39', '40', '41', '42', '43', '44'], colors: [['Brown', '#4A3326'], ['Black', '#1A1A1A'], ['Tan', '#8E5D3A']], images: img('loafer'), desc: 'Leather penny loafer on a stacked heel.' },
    { id: 's1', name: 'Heavyweight Hoodie', cat: 'street', gen: 'uni', type: 'tops', price: 169000, badge: 'New', avail: 'Ready stock', sizes: S, colors: [['Black', '#1C1C1C'], ['Heather', '#B8B8B4'], ['Washed', '#6F6A62']], images: img('hoodie'), desc: 'Brushed heavyweight fleece in a boxy fit with a double-layer hood.' },
    { id: 's2', name: 'Boxy Logo Tee', cat: 'street', gen: 'uni', type: 'tops', price: 89000, badge: '', avail: 'Ready stock', sizes: S, colors: [['White', '#F3F3F0'], ['Black', '#1C1C1C'], ['Washed', '#8D8C88']], images: img('tee'), desc: 'Heavy cotton tee with a dropped shoulder and a small Valour chest logo.' },
    { id: 's3', name: 'Baggy Denim', cat: 'street', gen: 'women', type: 'pants', price: 199000, badge: '', avail: 'Ready stock', sizes: W, colors: [['Indigo', '#2F3D5A'], ['Mid Wash', '#7D8FA8'], ['Black', '#232323']], images: img('jeans'), desc: 'Wide-leg rigid denim cut long, so it stacks at the hem.' },
    { id: 's4', name: 'Ribbed Beanie', cat: 'street', gen: 'acc', type: 'accessories', price: 59000, badge: '', avail: 'Ready stock', sizes: O, colors: [['Black', '#1D1D1D'], ['Acid', '#C8D63B'], ['Grey', '#9A9A96']], images: img('beanie'), desc: 'Fine-rib beanie with a deep turn-up and a woven label.' }
  ];
})();
