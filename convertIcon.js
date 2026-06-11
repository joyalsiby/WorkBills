import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const svgPath = path.resolve( './public/logo.svg' );
const pngPath = path.resolve( './public/logo.png' );
const icoPath = path.resolve( './public/logo.ico' );

function createIcoFromPng( pngBuffer ) {
  const header = Buffer.alloc( 6 );
  header.writeUInt16LE( 0, 0 );
  header.writeUInt16LE( 1, 2 );
  header.writeUInt16LE( 1, 4 );

  const directoryEntry = Buffer.alloc( 16 );
  directoryEntry.writeUInt8( 0, 0 ); // 256px
  directoryEntry.writeUInt8( 0, 1 ); // 256px
  directoryEntry.writeUInt8( 0, 2 );
  directoryEntry.writeUInt8( 0, 3 );
  directoryEntry.writeUInt16LE( 1, 4 );
  directoryEntry.writeUInt16LE( 32, 6 );
  directoryEntry.writeUInt32LE( pngBuffer.length, 8 );
  directoryEntry.writeUInt32LE( header.length + directoryEntry.length, 12 );

  return Buffer.concat( [ header, directoryEntry, pngBuffer ] );
}

async function convert() {
  try {
    if ( fs.existsSync( svgPath ) ) {
      await sharp( svgPath )
        .resize( 256, 256 )
        .png()
        .toFile( pngPath );
      console.log( 'Successfully created logo.png' );

      const pngBuffer = await fs.promises.readFile( pngPath );
      const icoBuffer = createIcoFromPng( pngBuffer );
      await fs.promises.writeFile( icoPath, icoBuffer );
      console.log( 'Successfully created logo.ico' );
    } else {
      console.error( 'logo.svg not found in public/' );
    }
  } catch ( error ) {
    console.error( 'Error during conversion:', error );
  }
}

convert();
