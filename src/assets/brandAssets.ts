/**
 * Official SCRIBBLE-IT & Njure Tech Brand Assets Registry (Client UI Only)
 *
 * Strictly imported only by React components so server/test TS modules remain
 * binary-asset-free under Node/tsx execution.
 */

import logoHorizontalLightTextSvg from '../../assets/brand/logos/transparent/scribble-it-horizontal-transparent-light-text.svg';
import logoHorizontalDarkTextSvg from '../../assets/brand/logos/transparent/scribble-it-horizontal-transparent-dark-text.svg';
import logoVerticalLightTextSvg from '../../assets/brand/logos/transparent/scribble-it-logo-transparent-light-text.svg';
import logoVerticalDarkTextSvg from '../../assets/brand/logos/transparent/scribble-it-logo-transparent-dark-text.svg';

import appIconSvg from '../../assets/brand/master/scribble-it-app-icon.svg';
import appIconOpaqueSvg from '../../assets/brand/master/scribble-it-app-icon-opaque.svg';
import masterSymbolSvg from '../../assets/brand/master/scribble-it-symbol.svg';
import brandIdentityBoardSvg from '../../assets/brand/previews/brand-identity-board.svg';

import webPlatformIconPng from '../../assets/brand/icons/web/icon-192.png';
import windowsPlatformIconPng from '../../assets/brand/icons/windows/128x128.png';
import macosPlatformIconPng from '../../assets/brand/icons/macos/icon.iconset/icon_128x128.png';
import linuxPlatformIconPng from '../../assets/brand/icons/linux/hicolor/128x128/apps/scribble-it.png';
import androidPlatformIconPng from '../../assets/brand/icons/android/play-store-icon-512.png';

import njureTechLogoPng from './images/njure_tech_logo.png';
import heroOpsImg from './images/hero_scribbleit_ops_1795074484892.jpg';
import wireframeStudioImg from './images/feature_wireframe_studio_1795074487495.jpg';
import telephonyDeskImg from './images/feature_telephony_desk_1795074484589.jpg';
import datacenterRackImg from './images/njure_datacenter_rack_1794469331556.jpg';
import securityTokenImg from './images/njure_security_token_1794469351579.jpg';

export const BRAND_ASSETS = {
  logoHorizontalLightTextSvg,
  logoHorizontalDarkTextSvg,
  logoVerticalLightTextSvg,
  logoVerticalDarkTextSvg,
  appIconSvg,
  appIconOpaqueSvg,
  masterSymbolSvg,
  brandIdentityBoardSvg,
  njureTechLogoPng,
  platformIcons: {
    web: webPlatformIconPng,
    windows: windowsPlatformIconPng,
    macos: macosPlatformIconPng,
    linux: linuxPlatformIconPng,
    android: androidPlatformIconPng,
  },
  photos: {
    heroOpsImg,
    wireframeStudioImg,
    telephonyDeskImg,
    datacenterRackImg,
    securityTokenImg,
  },
} as const;
