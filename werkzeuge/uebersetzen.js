ObjC.import('Foundation');
function rd(p){return $.NSString.stringWithContentsOfFileEncodingError(p,$.NSUTF8StringEncoding,null).js}
function wr(p,s){$(s).writeToFileAtomicallyEncodingError(p,true,$.NSUTF8StringEncoding,null)}
function run(argv){
  var self=this; var g=(function(){return this})(); 
  eval(rd(argv[0]));
  var B=(typeof Babel!=='undefined')?Babel:g.Babel;
  var out=B.transform(rd(argv[1]),{sourceType:'script',compact:false,comments:true,
    presets:[['env',{targets:{ios:'9'},modules:false,loose:true}]]}).code;
  wr(argv[2],out); return 'ok '+out.length;
}
