const paths={
history:'M3 11a9 9 0 1 1 2 7 M3 5v6h6 M12 7v6l4 2',
folder:'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z M3 11h18',
star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
cloud:'M6 19a5 5 0 0 1-1-10 7 7 0 0 1 13 1 4.5 4.5 0 0 1 0 9z',
shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m6-8q1-1 3-1h3m-3-3 3 3-3 3',
down:'M6 9l6 6 6-6',bars:'M5 20v-5m7 5V9m7 11V4',
bookmark:'M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-5z',
trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4 0v-7',
edit:'M12 4H5q-2 0-2 2v13q0 2 2 2h13q2 0 2-2v-7M9 15l1-4 9-9 3 3-9 9z',
trophy:'M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 6m11-6h4q0 7-5 6M12 15v6m-5 0h10',
close:'M5 5l14 14M5 19 19 5', save:'M3 3h14l4 4v14H3zM8 3v6h8V3M8 21v-7h8v7'
};
document.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',
'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[el.dataset.i]+'"/></svg>'));
const sprites=[
['bbbeeeeebb','bbehhhllee','behhhllddde','ehhhlhldddde','elllllllllde','bedlhhllldeb','bbedlhhldeb','bbbedllde','bbbbedde','bbbbbee'],
['bbeeeebbeeee','belhhleelllle','ellhllllllllle','elhwhllllldlle','ellhllllldllle','elllllllllllle','eldeeeeeeeldde','edebbbbbbbbed e'.replace(' ',''),'ee bbbbbbbbbbee'.replace(' ','')],
['beeeeeeeeeee','ehhhhhhhhllde','ehlllllllddde','eehllllllee e'.replace(' ',''),'behldddlld','behlllllld','behldddlld','behlllllld','beeeeeeeeld','ehlllllldld','eleeeeeeeed','beeeeeeeee'],
['bbbbbeeeee','bbbbehhhle','bbbehhlle','bbehhlle','behhlleeee','ehhhllllle','eeeelddde','bbbeldde','bbellde','be llde'.replace(' ',''),'beld e'.replace(' ',''),'bee']
];
document.querySelectorAll('article h3').forEach((el,i)=>{
let rects='';
sprites[i].forEach((row,y)=>[...row].forEach((c,x)=>{
if(c!=='b')rects+='<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="var(--'+c+')"/>';
}));
el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 '+[11,14,13,10][i]+' '+sprites[i].length+'" shape-rendering="crispEdges">'+rects+'</svg>');
});
