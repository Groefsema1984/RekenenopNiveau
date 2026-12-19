import { Config } from '@remotion/cli/config';

// Rustige kwaliteit: JPEG-tussenbeelden, H.264, geen alpha.
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setCodec('h264');
Config.setCrf(20);
