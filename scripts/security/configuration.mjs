import {readdir,readFile} from 'node:fs/promises';
import {join,basename,extname,relative,resolve,sep} from 'node:path';
import {builtinModules,createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';

const root = process.cwd();
const problems = [];
const browserPackages = new Set(['@stychco/types','@stychco/api-client','@stychco/validation']);
const builtins = new Set(builtinModules);
async function walk(dir,inspect) {
  for (const item of await readdir(dir,{withFileTypes:true})) {
    const path=join(dir,item.name);
    if(item.isSymbolicLink()) problems.push(path+' is a linked input');
    else if(item.isDirectory()) await walk(path,inspect);
    else await inspect(path);
  }
}
for(const app of ['storefront','admin']) {
  await walk('apps/'+app+'/public',async path=>{
    if(basename(path)!=='.gitkeep' && !/\.(png|jpe?g|webp|avif|woff2|glb|ktx2|mp4|webm)$/i.test(path)) problems.push(path+' requires public-file review');
    if(path.split(sep).slice(0,-1).some(s=>s.startsWith('.'))) problems.push(path+' uses a hidden directory');
  });
  const prefix=app==='admin'?'VITE_':'NEXT_PUBLIC_';
  for(const line of (await readFile('apps/'+app+'/.env.example','utf8')).split(/\r?\n/)){
    if(line.trim() && !line.startsWith('#') && !line.startsWith(prefix+'API_URL=')) problems.push(app+' has an unreviewed public setting');
  }
}
for(const dir of ['apps/admin','apps/storefront','packages/types','packages/api-client','packages/validation']){
  const require=createRequire(resolve(dir,'package.json'));
  const ts=require('typescript');
  const config=ts.readConfigFile(join(dir,'tsconfig.json'),ts.sys.readFile);
  const options=ts.parseJsonConfigFileContent(config.config,ts.sys,resolve(dir)).options;
  await walk(dir+'/src',async path=>{
    if(!/\.[cm]?[jt]sx?$/.test(path)) return;
    const file=ts.createSourceFile(path,await readFile(path,'utf8'),ts.ScriptTarget.Latest,true);
    function visit(node){
      let spec;
      if(ts.isImportDeclaration(node)||ts.isExportDeclaration(node)) spec=node.moduleSpecifier;
      if(ts.isCallExpression(node)&&(node.expression.kind===ts.SyntaxKind.ImportKeyword ||node.expression.getText(file)==='require')) spec=node.arguments[0];
      if(spec){
        if(!ts.isStringLiteralLike(spec)) problems.push(path+' requires a statically reviewable import');
        else {
          const id=spec.text;
          const resolved=ts.resolveModuleName(id,resolve(path),options,ts.sys).resolvedModule?.resolvedFileName;
          const dest=resolved ? relative(root,resolved).split(sep).join('/') : '';
          const proxy=path.split(sep).join('/')==='apps/storefront/src/proxy.ts';
          if ((builtins.has(id)||id.startsWith('node:')) && !(proxy && id==='node:crypto') ||
            /^(?:@prisma\/|pg$|postgres$|@stychco\/api(?:\/|$))/.test(id) ||
            id.startsWith('@stychco/')&&!browserPackages.has(id.split('/').slice(0,2).join('/')) ||
            dest && !dest.startsWith(dir+'/') && !dest.startsWith('node_modules/') && !/^packages\/(?:api-client|types|validation)\//.test(dest)) problems.push(path+' crosses its runtime boundary');
        }
      }
      ts.forEachChild(node,visit);
    }
    visit(file);
  });
}
for(const dir of ['apps/admin/dist','apps/storefront/.next/static']){
  await walk(dir,async path=>{
    if(extname(path)==='.map') problems.push(path+' exposes a production source map');
    if(/\.(js|css|html|json|map)$/.test(path) && (await readFile(path,'utf8')).includes('STYCH_PRIVATE_BUILD_CANARY_01')) problems.push(path+' contains the private verification canary');
  });
}
for(const path of ['apps/api/.env','apps/admin/.env.production','.security-reports/evidence.json']){
  execFileSync('git',['check-ignore','--quiet','--',path]);
}
if(problems.length) throw Error(problems.join('\n'));
console.log('Checked public files, environment examples, source import boundaries, browser outputs and Git exclusions.');
