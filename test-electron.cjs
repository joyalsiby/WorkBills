const { exec } = require( 'child_process' );
const child = exec( 'npx electron dist-electron/main.js' );

child.stdout.on( 'data', ( data ) => console.log( data.trim() ) );
child.stderr.on( 'data', ( data ) => console.error( data.trim() ) );

setTimeout( () => {
  child.kill();
  process.exit( 0 );
}, 6000 );
