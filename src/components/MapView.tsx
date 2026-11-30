import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as maplibregl from 'maplibre-gl';
import { setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol } from 'pmtiles';
import {
  Map as MapIcon,
  Globe,
  Crosshair,
  Loader2,
  Layers,
  Sun,
  Moon,
} from 'lucide-react';
import { ParcelPoint, CarrierId } from '../types/parcel';
import {
  GroupedPointsIndex,
  buildSpatialPointGroups,
} from '../services/pointGrouping';

setWorkerUrl(workerUrl);

let protocolRegistered = false;
function ensurePmtilesProtocol() {
  if (!protocolRegistered) {
    const protocol = new Protocol();
    maplibregl.addProtocol('pmtiles', protocol.tile);
    protocolRegistered = true;
  }
}

export interface CameraTarget {
  lat: number;
  lng: number;
  zoom?: number;
  timestamp: number;
}

interface MapViewProps {
  points: ParcelPoint[];
  groupedIndex?: GroupedPointsIndex;
  selectedPoint: ParcelPoint | null;
  onSelectPoint: (point: ParcelPoint | null) => void;
  userLocation: { lat: number; lng: number; accuracy?: number } | null;
  cameraTarget?: CameraTarget | null;
  leftPadding?: number;
  bottomPadding?: number;
  topPadding?: number;
  onLocateUser?: () => void;
  isLocating?: boolean;
  mobileSheetState?: 'collapsed' | 'half' | 'full';
  isDark?: boolean;
  onToggleDark?: () => void;
}

const PIN_W = 48;
const PIN_H = 58;
const PIN_CX = 24;
const PIN_CY = 21;
const PIN_OUTER_R = 18.5;
const PIN_INNER_R = 15.6;
const PIN_TIP_Y = 53;
const PIN_PIXEL_RATIO = 3;

// Styczne punkty koła i szpicu pinezki dają idealnie gładką sylwetkę kropli bez załamań
const PIN_PATH = `M ${PIN_CX} ${PIN_TIP_Y} L 8.9 31.7 A ${PIN_OUTER_R} ${PIN_OUTER_R} 0 1 1 39.1 31.7 Z`;

const VALID_CARRIERS = new Set<CarrierId>([
  'inpost',
  'dhl',
  'orlen',
  'dpd',
  'gls',
  'poczta',
]);

function generatePinSvg(carrier: CarrierId, isSelected = false): string {
  const filterId = `pdrop_${carrier}_${isSelected ? 1 : 0}`;
  let badgeContent = '';

  if (carrier === 'inpost') {
    const targetW = PIN_INNER_R * 1.66;
    const s = targetW / 323;
    const ox = 221.5 * s;
    const oy = 123 * s;
    badgeContent = `
      <circle cx="${PIN_CX}" cy="${PIN_CY}" r="${PIN_INNER_R}" fill="#FFD11A" stroke="#EAB308" stroke-width="0.7"/>
      <g transform="translate(${PIN_CX - ox}, ${PIN_CY - oy}) scale(${s})">
        <path fill="#1E293B" fill-rule="evenodd" d="M264.73,138.08c3.71-3.68,5.57-8.63,5.57-14.72,0-6.39-1.85-11.43-5.48-15.07-3.71-3.63-9.01-5.47-15.92-5.47h-21.35v59.7h9.96v-18.88h12.08c6.34,0,11.43-1.84,15.14-5.56ZM249.76,112.5c6.94,0,10.44,3.63,10.44,10.86,0,3.37-.95,6-2.8,7.88-1.85,1.89-4.49,2.8-7.81,2.8h-12.12v-21.55h12.3ZM170.17,102.95h-9.97v59.7h9.97v-59.7ZM377.75,163.62c1.72,0,3.41-.22,5-.61h.05v-8.24c-.83.12-1.67.18-2.5.18-2.5,0-4.14-.57-4.92-1.62-.65-.83-.99-2.54-.99-5.17v-24.18h8.58v-8.01h-8.58v-12.92h-9.67v45.72c0,5.48.69,9.15,2.11,11.13,1.77,2.5,5.39,3.73,10.91,3.73ZM208.01,162.74h9.79v-30.31c0-5.08-1.42-9.03-4.18-11.83-2.76-2.85-6.47-4.51-11.13-4.51-10.74,0-22.65,2.67-22.65,2.67v43.97h9.79v-36.92c3.41-.75,8.11-1.45,11.04-1.23,4.75.4,7.33,3.64,7.33,9.64v28.51ZM316.45,139c0,7.18-1.98,12.97-5.95,17.35-3.97,4.38-9.11,6.57-15.4,6.57s-11.48-2.19-15.4-6.57c-3.97-4.38-5.95-10.16-5.95-17.34s1.98-12.96,5.95-17.3c3.97-4.33,9.1-6.53,15.4-6.53s11.52,2.19,15.49,6.53c3.88,4.38,5.86,10.12,5.86,17.3ZM306.36,139.04c0-4.51-1.03-8.06-3.06-10.69-2.07-2.63-4.79-3.94-8.2-3.94s-6.13,1.32-8.19,3.98c-2.07,2.67-3.06,6.22-3.06,10.65s1.03,8.06,3.06,10.69c2.07,2.63,4.79,3.94,8.19,3.94s6.13-1.32,8.2-3.94c2.03-2.63,3.06-6.18,3.06-10.69ZM353.77,158.41c3.45-2.89,5.18-6.61,5.18-11.12,0-7.01-4.27-11.3-12.86-12.92-3.62-.66-7.29-1.32-11-1.89-2.63-.7-3.92-2.01-3.92-3.9,0-3.28,2.85-4.9,8.58-4.9,4.48,0,8.5,1.58,11.99,4.73l5.82-6.22c-4.83-4.56-10.65-6.83-17.51-6.83-5.65,0-10.18,1.36-13.59,4.12-3.41,2.75-5.09,6.22-5.09,10.29s1.38,7.05,4.18,9.07c2.42,1.66,6.38,2.89,12,3.72,4.66.74,7.51,1.31,8.58,1.71,1.85.7,2.76,2.01,2.76,3.9,0,1.62-.82,3.02-2.42,4.12-1.6,1.1-3.75,1.66-6.51,1.66-4.92,0-9.24-1.84-12.95-5.52l-7.42,6.31c4.83,5.35,11.65,8.01,20.49,8.01,5.65,0,10.22-1.44,13.67-4.33h0Z"/>
        <path fill="#1E293B" fill-rule="evenodd" d="M95.37,133.3s-7.82,3.03-17.47,3.03-17.47-3.03-17.47-3.03c0,0,7.82-3.03,17.47-3.03s17.47,3.03,17.47,3.03Z"/>
        <path fill="#1E293B" fill-rule="evenodd" d="M119.52,88.77s-6.93-4.68-12.33-12.53c-5.39-7.86-7.21-15.92-7.21-15.92,0,0,6.93,4.67,12.33,12.53,5.4,7.86,7.21,15.92,7.21,15.92Z"/>
        <path fill="#1E293B" fill-rule="evenodd" d="M101.83,107.98s-8.35-.93-16.87-5.38c-8.52-4.45-13.98-10.73-13.98-10.73,0,0,8.35.93,16.87,5.38,8.52,4.45,13.98,10.73,13.98,10.73Z"/>
        <path fill="#1E293B" fill-rule="evenodd" d="M119.52,177.67s-6.93,4.68-12.33,12.53c-5.39,7.85-7.21,15.92-7.21,15.92,0,0,6.93-4.67,12.33-12.53,5.4-7.85,7.21-15.92,7.21-15.92Z"/>
        <path fill="#1E293B" fill-rule="evenodd" d="M101.83,158.46s-8.35.93-16.87,5.38c-8.52,4.45-13.98,10.73-13.98,10.73,0,0,8.35-.93,16.87-5.38s13.98-10.73,13.98-10.73Z"/>
        <path fill="#1E293B" fill-rule="evenodd" d="M122.11,147.89h0c6.29,16.11,16.4,27.66,34.46,30.4-2.06.28-4.15.45-6.29.46-25.59.11-46.44-20.17-46.55-45.3-.11-25.13,20.54-45.6,46.13-45.71,2.28-.01,4.52.15,6.72.45-20.69,2.58-34.49,18.64-37.22,39.08-.87,12.46,13.64,16.67,13.64,16.67,0,0-5.94,3.88-10.89,3.96t0,0h0Z"/>
      </g>
    `;
  } else if (carrier === 'dhl') {
    // Przycięty zwarty znak DHL (krótsze boczne linie), dzięki czemu litery w kółku są duże i wyraźne
    const targetW = PIN_INNER_R * 1.72;
    const sx = targetW / 20.5;
    const sy = sx * 1.12;
    const ox = 12.05 * sx;
    const oy = 12.0 * sy;
    badgeContent = `
      <circle cx="${PIN_CX}" cy="${PIN_CY}" r="${PIN_INNER_R}" fill="#FFD11A" stroke="#EAB308" stroke-width="0.7"/>
      <g transform="translate(${PIN_CX - ox}, ${PIN_CY - oy}) scale(${sx}, ${sy})">
        <path fill="#DC2626" d="m4.22 10.303-.767 1.043h4.18c.21 0 .208.078.105.218-.105.142-.28.39-.386.534-.054.073-.154.207.171.207h1.71l.505-.69c.314-.426.028-1.312-1.095-1.312H4.22zm7.204 0-1.475 2.002h5.39l1.473-2.002H14.61l-.843 1.146h-.985l.846-1.146h-2.203zm6.105 0-1.474 2.002h2.334l1.472-2.002H17.53zm-12.845 1.3-1.54 2.094h3.754c1.24 0 1.932-.844 2.145-1.136h-2.56c-.326 0-.226-.133-.172-.207.107-.143.283-.388.388-.53.104-.14.107-.22-.105-.22h-1.91zM2.15 12.562l-.176.242h1.424l.176-.242H2.15zm7.612 0-.836 1.136h2.203l.836-1.136H9.762zm3.185 0-.836 1.136h2.203l.836-1.136h-2.203zm2.918 0s-.159.22-.238.326c-.276.374-.033.81.87.81h3.538l.834-1.136h-5.004zm5.408 0-.177.242h1.08l.177-.242h-1.08zM2.0 13.01l-.178.24h1.246l.178-.24H2.0zm18.943 0-.175.24h1.18l.175-.24h-1.18zM1.92 13.457l-.176.24h.996l.176-.24H1.92zm18.695 0-.177.24h1.14l.177-.24h-1.14z"/>
      </g>
    `;
  } else if (carrier === 'orlen') {
    const targetW = PIN_INNER_R * 1.62;
    const s = targetW / 55.7;
    const ox = 39.55 * s;
    const oy = 41.1 * s;
    badgeContent = `
      <circle cx="${PIN_CX}" cy="${PIN_CY}" r="${PIN_INNER_R}" fill="#E3182D" stroke="#DC2626" stroke-width="0.7"/>
      <g transform="translate(${PIN_CX - ox}, ${PIN_CY - oy}) scale(${s})">
        <path d="M61.8016543,49.733738 C61.8008707,50.5410583 62.4296289,50.9303393 63.3857073,50.9303393 C64.1629622,50.9287707 64.7909361,50.656091 65.0996943,50.4414504 L65.0996943,48.8056335 C64.4983871,48.6309929 63.9945962,48.5329537 63.3663609,48.5329537 C62.2978642,48.5329537 61.8016543,49.081189 61.8016543,49.733738 Z M67.4089753,46.6226269 L67.4089753,51.0542609 C67.4089753,51.4511236 67.3041387,51.6730844 66.9846616,51.893738 C66.4884524,52.2200125 65.2521126,52.8482478 63.2515897,52.8482478 C60.6779949,52.8482478 59.5190407,51.4511236 59.5190407,49.7873328 C59.5190407,48.277006 60.5553805,46.9136073 63.0479296,46.9136073 C63.8366877,46.9136073 64.4832237,47.0100779 65.0996943,47.1878557 L65.0996943,46.5428884 C65.0996943,45.6589668 64.6654459,45.171908 63.4460995,45.171908 C62.8892368,45.171908 62.2528969,45.3219733 61.7755113,45.4906008 C61.528191,45.5596204 61.3336812,45.5962217 61.1483217,45.5962217 C60.572374,45.5962217 60.1028315,45.1183132 60.1028315,44.5792282 C60.1028315,44.2176596 60.2369492,43.7672021 60.8915897,43.4992282 C61.3781256,43.2892936 62.34074,43.0241955 63.4460995,43.0241955 C66.01891,43.0241955 67.4089753,44.1303393 67.4089753,46.6226269 Z M52.5791714,44.2712544 L52.5791714,46.7452413 L52.7551191,46.7452413 C53.1352498,46.7452413 53.2944655,46.6916465 53.6413936,46.3392282 L56.2753805,43.6079864 C56.6024394,43.2539995 56.9302825,43.1313851 57.2557727,43.1313851 C57.9289753,43.1313851 58.4683217,43.6767446 58.4683217,44.340274 C58.4683217,44.6511236 58.3786485,44.942104 58.0432237,45.2683786 L55.374727,47.8158295 L58.0976028,50.6375289 C58.3893675,50.9470714 58.5028315,51.2380518 58.5028315,51.5583132 C58.5028315,52.2200125 57.9634851,52.7593589 57.3025701,52.7593589 C56.9655766,52.7593589 56.6293675,52.6275942 56.3817858,52.3426269 L53.6942041,49.4443263 C53.3587792,49.0796204 53.1901518,49.0461563 52.844008,49.0461563 L52.5791714,49.0461563 L52.5791714,51.5214504 C52.5791714,52.2124308 52.0573413,52.7685093 51.3674067,52.7685093 C50.7208707,52.7685093 50.1647923,52.1941302 50.1647923,51.5198818 L50.1647923,44.2712544 C50.1647923,43.5711236 50.6772106,43.0241955 51.3674067,43.0241955 C52.0298904,43.0241955 52.5791714,43.5711236 52.5791714,44.2712544 Z M48.5159034,44.5162217 C48.5159034,44.8257642 48.4076681,45.1794897 48.1519819,45.4906008 L43.9415243,50.4247184 L47.2850538,50.4247184 C47.9749884,50.4247184 48.5242694,50.8673328 48.5242694,51.5583132 C48.5234851,52.2124308 47.9749884,52.681189 47.2850538,52.6796243 L42.3057073,52.6796243 C41.4325047,52.6796243 40.8743348,52.1219733 40.8743348,51.3638034 C40.8743348,51.0542609 40.97891,50.6913851 41.2351191,50.3894243 L45.4458381,45.4294243 L42.313289,45.4294243 C41.6437466,45.4294243 41.0764263,45.0126923 41.0764263,44.3324308 C41.0759034,43.6675942 41.6246616,43.1912544 42.313289,43.1912544 L47.0827008,43.1912544 C47.9590407,43.1912544 48.5159034,43.7473328 48.5159034,44.5162217 Z M39.8740734,45.7034112 C39.8738119,46.3483786 39.3415243,46.8707315 38.696557,46.8707315 C38.3151191,46.8707315 37.9276681,46.6380518 37.7410015,46.3300779 C37.3851845,45.6330844 36.7679296,45.3298165 35.9977335,45.3298165 C34.9106747,45.3298165 34.2390407,45.9669406 34.1310668,47.0207969 C34.0887139,47.4973982 34.0978642,48.3274635 34.14074,48.7993589 C34.2471453,49.885372 34.928191,50.5410583 35.9982564,50.5410583 C36.7679296,50.5410583 37.3851845,50.2393589 37.7410015,49.5407969 C37.9276681,49.2315158 38.3151191,49.0017119 38.6968185,49.0017119 C39.3415243,49.0017119 39.8740734,49.5240648 39.8738119,50.1674635 C39.8738119,51.4511236 38.2186485,52.8482478 35.9268838,52.8482478 C33.6636158,52.8482478 31.9219165,51.2566138 31.7441387,49.1164831 C31.6806093,48.4793589 31.6806093,47.4268099 31.7441387,46.657921 C31.8777335,44.5455027 33.6202171,43.0241955 35.9268838,43.0241955 C38.2186485,43.0241955 39.8740734,44.4197511 39.8740734,45.7034112 Z M24.4636158,49.733738 C24.4636158,50.5410583 25.0915897,50.9287707 26.0474067,50.9287707 C26.824923,50.9287707 27.4518511,50.656091 27.7632237,50.4414504 L27.7632237,48.8056335 C27.1608707,48.6325616 26.6562956,48.5329537 26.0283217,48.5329537 C24.9579949,48.5329537 24.4636158,49.0796204 24.4636158,49.733738 Z M30.0706747,46.6226269 L30.070938,51.0542609 C30.071459,51.4511236 29.9629622,51.6730844 29.6463609,51.893738 C29.1498904,52.2200125 27.9130276,52.8482478 25.9138119,52.8482478 C23.3404786,52.8482478 22.183093,51.4511236 22.183093,49.7873328 C22.183093,48.277006 23.216557,46.9136073 25.7104132,46.9136073 C26.4970799,46.9136073 27.1433544,47.0100779 27.7632237,47.1878557 L27.7632237,46.5428884 C27.7632237,45.6589668 27.3292368,45.171908 26.1080603,45.171908 C25.5511975,45.171908 24.9151191,45.3219733 24.4382564,45.4906008 C24.1898904,45.5596204 23.9959034,45.5962217 23.8113283,45.5962217 C23.2338119,45.5977903 22.7660995,45.1183132 22.7666224,44.5792282 C22.7660995,44.2176596 22.8983871,43.7672021 23.5525047,43.4992282 C24.0390407,43.2892936 25.004008,43.0241955 26.1077988,43.0241955 C28.6827008,43.0241955 30.071459,44.1303393 30.0706747,46.6226269 Z M14.892374,45.8521694 L14.8928969,50.0555681 C15.1825701,50.2485093 15.9010015,50.4953067 16.635642,50.4953067 C17.7300211,50.4953067 18.3342041,49.8487707 18.4042694,48.7993589 C18.4487139,48.1606661 18.4487139,47.586287 18.4047923,47.0545223 C18.3151191,46.0359603 17.696557,45.3298165 16.5551191,45.3298165 C15.9708054,45.3298165 15.2202171,45.5977903 14.892374,45.8521694 Z M20.7993021,46.6241955 C20.8719819,47.3470714 20.8628315,48.4440648 20.7993021,49.1700779 C20.6306747,51.2916465 19.2074067,52.8066792 16.8900211,52.8066792 C16.1938119,52.8066792 15.3953805,52.6090321 14.892374,52.3794897 L14.8928969,54.329555 C14.8928969,55.0187053 14.3360341,55.5672021 13.6811322,55.5672021 C12.9812629,55.5672021 12.469106,55.0187053 12.469106,54.329555 L12.469106,44.7658949 C12.469106,44.5010583 12.5391714,44.3232805 12.7715897,44.1640648 C13.353289,43.7473328 14.7587792,43.0241955 16.5817858,43.0241955 C18.9255766,43.0241955 20.6068838,44.5010583 20.7993021,46.6241955 Z M31.3077993,31.3023655 C31.3083217,30.493738 30.8215243,30.009555 29.8515897,30.009555 L29.2058381,30.009555 L29.2053152,32.6040648 L29.8515897,32.6040648 C30.8212629,32.6040648 31.3077993,32.1159603 31.3077993,31.3023655 Z M18.0372106,26.7758295 C21.4325047,26.7758295 24.1867531,29.6856335 24.1867531,33.0892936 C24.1867531,36.4858949 21.4325047,39.2401433 18.0366877,39.2401433 C14.473289,39.2401433 11.7169492,36.4858949 11.7166877,33.0892936 C11.7166877,29.6864178 14.4727662,26.7758295 18.0372106,26.7758295 Z M25.4779949,27.097921 L30.3352498,27.097921 C33.4139426,27.097921 35.0325047,28.5562217 35.0325047,31.1457642 C35.0325047,32.7598818 34.0625701,33.8968753 32.7666224,34.0587053 L35.8427008,38.912823 L31.1459688,38.912823 L29.2058381,35.0309929 L29.2058381,38.912823 L25.4779949,38.912823 L25.4779949,27.097921 Z M36.9715897,27.097921 L41.1859688,27.097921 L41.1857073,35.672823 L44.909106,35.672823 L44.909106,38.912823 L36.9715897,38.912823 L36.9715897,27.097921 Z M46.2066224,27.097921 L54.4586485,27.097921 L54.4586485,30.0103393 L49.9234851,30.009555 L49.9234851,31.4699472 L52.3530276,31.4699472 L52.3530276,34.2192282 L49.9234851,34.2192282 L49.9234851,35.672823 L54.9420472,35.672823 L54.9428315,38.912823 L46.2066224,38.9123001 L46.2066224,27.097921 Z M56.2387792,27.097921 L59.7995636,27.097921 L63.8466224,33.2500779 C63.8466224,32.4367446 63.6858381,31.7925616 63.6858381,31.3031498 C63.6858381,31.1457642 63.6858381,31.1457642 63.6858381,30.9834112 L63.6858381,27.097921 L67.4089753,27.097921 L67.4089753,38.912823 L63.8466224,38.912823 L59.7995636,32.7609276 C59.9634851,33.411908 59.9634851,34.0587053 59.9627008,34.5439341 L59.9627008,38.912823 L56.2387792,38.9123001 L56.2387792,27.097921 Z M18.0372106,35.5159603 C19.3300211,35.5159603 20.45891,34.3784439 20.45891,33.0892936 C20.4583871,31.6323001 19.3300211,30.6605354 18.0366877,30.6605354 C16.5786485,30.6605354 15.4413936,31.6323001 15.4413936,33.0892936 C15.4413936,34.3784439 16.5786485,35.5159603 18.0372106,35.5159603 L18.0372106,35.5159603 Z" fill="#FFFFFF"/>
      </g>
    `;
  } else if (carrier === 'dpd') {
    const targetW = PIN_INNER_R * 1.66;
    const s = targetW / 49;
    const ox = 24.5 * s;
    const oy = 10.35 * s;
    badgeContent = `
      <circle cx="${PIN_CX}" cy="${PIN_CY}" r="${PIN_INNER_R}" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="0.8"/>
      <g transform="translate(${PIN_CX - ox}, ${PIN_CY - oy}) scale(${s})">
        <path fill="#e11d48" d="M10.4 1.6 L19.6 6.5 V16.2 L10.4 20.4 L1.2 16.2 V6.5 Z"/>
        <path fill="#f43f5e" d="M10.4 1.6 L19.6 6.5 L10.4 11.4 L1.2 6.5 Z"/>
        <path fill="#be123c" d="M10.4 11.4 V20.4 L1.2 16.2 V6.5 Z"/>
        <path fill="#e11d48" d="M10.4 11.4 V20.4 L19.6 16.2 V6.5 Z"/>
        <path fill="#ffffff" fill-opacity="0.92" d="M10.4 4.3 L14.1 6.3 L10.4 8.2 L6.7 6.3 Z"/>
        <path fill="#334155" d="m 32.17 16.57 c -0.91 0.25 -2.1 0.36 -3.11 0.36 -2.65 0 -4.38 -1.38 -4.38 -3.89 0 -2.39 1.63 -3.94 4 -3.94 0.53 0 1.1 0.06 1.44 0.23 l 0 -3.47 2.05 0 z m -2.05 -5.46 c -0.32 -0.15 -0.76 -0.23 -1.27 -0.23 -1.25 0 -2.07 0.76 -2.07 2.1 0 1.42 0.89 2.22 2.35 2.22 0.25 0 0.66 0 0.99 -0.08 z m 18.92 5.46 c -0.91 0.25 -2.1 0.36 -3.13 0.36 -2.62 0 -4.38 -1.38 -4.38 -3.89 0 -2.39 1.63 -3.94 4 -3.94 0.55 0 1.1 0.06 1.44 0.23 l 0 -3.47 2.07 0 z M 46.97 11.11 c -0.32 -0.15 -0.74 -0.23 -1.25 -0.23 -1.27 0 -2.1 0.76 -2.1 2.1 0 1.42 0.91 2.22 2.37 2.22 0.25 0 0.64 0 0.97 -0.08 z m -11.56 0 c 0.34 -0.15 0.83 -0.19 1.23 -0.19 1.27 0 2.14 0.72 2.14 2.01 0 1.52 -0.97 2.22 -2.26 2.24 l 0 1.76 0.11 0 c 2.67 0 4.25 -1.46 4.25 -4.06 0 -2.37 -1.69 -3.77 -4.19 -3.77 -1.27 0 -2.52 0.3 -3.34 0.63 l 0 10.05 2.07 0 z"/>
      </g>
    `;
  } else if (carrier === 'gls') {
    const targetW = PIN_INNER_R * 1.62;
    const s = targetW / 831;
    const ox = 422.5 * s;
    const oy = 148 * s;
    badgeContent = `
      <circle cx="${PIN_CX}" cy="${PIN_CY}" r="${PIN_INNER_R}" fill="#0F3A8D" stroke="#1E3A8A" stroke-width="0.7"/>
      <g transform="translate(${PIN_CX - ox}, ${PIN_CY - oy}) scale(${s})">
        <path fill="#FFFFFF" d="M179.2,7.3c14,0.7,27.7,2.6,41.5,5.2c7.4,1.4,14.8,3,22,5.4c1.1,0.4,2.2,0.9,3.3,1.2c1,0.3,1.3,0.8,1.3,1.9c0,22.4,0,44.9,0,67.3c0,1.3,0,2.6,0,4c-4.2-1.2-8.3-2.4-12.4-3.6c-13.1-3.7-26.5-6.7-40-8.5c-12.4-1.7-24.9-2.2-37.4-0.5c-10.8,1.4-21.1,4.3-30.4,10.1c-11.7,7.3-19.2,17.8-23.6,30.7c-2.8,8.4-4.1,17.1-4.4,26c-0.3,7.9,0,15.8,1.2,23.7c1.5,9.3,4.2,18.2,9.5,26.1c7,10.3,16.9,16.2,28.8,18.9c6.5,1.5,13.1,2.3,19.7,1.6c12.4-1.2,23.3-5.8,31.5-15.7c0.4-0.4,0.7-0.9,1-1.4c0.1-0.1,0.1-0.2,0.1-0.3c-0.4-0.2-0.9-0.1-1.3-0.1c-15.8,0-31.7,0-47.5,0c-1.1,0-1.5-0.2-1.5-1.4c0-19.4,0-38.7,0-58.1c0-1.1,0.3-1.4,1.4-1.4c44.3,0,88.5,0,132.8,0c1.1,0,1.4,0.3,1.4,1.4c0,47.8,0,95.7,0,143.5c0,1-0.2,1.3-1.3,1.3c-17.9,0-35.8,0-53.8,0c-1.2,0-1.4-0.4-1.4-1.5c0.1-12.6,0.2-25.2,0.3-37.8c0-0.4,0-0.9-0.2-1.4c-0.4,0.7-0.7,1.4-1.1,2.1c-5.6,10.4-13.8,18.4-23.4,24.9c-13,8.7-27.3,14-42.7,16.6c-4.5,0.7-8.9,1.2-13.5,1.4c-0.5,0.2-1,0-1.5,0.1c-1,0-2,0-3,0c-0.6,0-1.2,0-1.7,0c-1.2,0-2.5,0-3.7,0c-0.6,0-1.2,0-1.9,0c-12.2,0-24.1-2-35.8-5.4c-6.6-1.9-13-4.4-19.2-7.5c-8.4-4.2-16.2-9.5-23.3-15.8c-7.7-6.9-14.7-14.6-20.4-23.3c-6.6-10-11.5-20.8-15-32.3c-2.1-7.1-3.8-14.4-4.8-21.8c-0.8-5.4-1.5-10.8-1.5-16.3c0-1.6-0.1-3.2-0.1-4.8c0-0.6,0-1.2,0-1.9c0-1.2,0-2.3,0-3.5c0-1.3,0-2.7,0-4c0-1.1,0-2.2,0-3.3c0-0.6,0-1.2,0-1.9c0-14,2.3-27.7,6.3-41.1c2.3-7.6,5.2-15,8.8-22.1c4.7-9.3,10.6-18,17.5-25.9c8.1-9.4,17.4-17.5,27.7-24.4c9.9-6.7,20.6-11.9,31.8-16c12.5-4.6,25.4-7.5,38.6-9.2c6.6-0.9,13.3-1.5,19.9-1.5c0.5,0,0.9,0,1.4,0c0.6,0,1.2,0,1.8,0c0.7-0.1,1.5,0.1,2.2-0.1c3.6,0,7.2,0,10.8,0c0.7,0.3,1.5,0.1,2.2,0.1c0.5,0,1.1,0,1.6,0c0.5,0,0.9,0,1.4,0C178.2,7.3,178.7,7.1,179.2,7.3z"/>
        <path fill="#FFFFFF" d="M303.9,148.1c0-45,0-90.1,0-135.1c0-1.2,0.3-1.4,1.4-1.4c28.2,0,56.5,0,84.7,0c1.1,0,1.3,0.3,1.3,1.4c0,66.3,0,132.6,0,198.9c0,1.6,0,1.6,1.6,1.6c30.8,0,61.7,0,92.5,0c1.2,0,1.4,0.3,1.4,1.4c0,22.8,0,45.6,0,68.4c0,1.2-0.4,1.4-1.5,1.4c-60,0-120,0-180,0c-1.3,0-1.5-0.3-1.5-1.6C303.9,238.1,303.9,193.1,303.9,148.1z"/>
        <path fill="#FFFFFF" d="M595.1,289.1c-7.6-0.2-15.2-0.6-22.7-1.2c-10.2-0.8-20.3-2-30.4-3.7c-8.8-1.5-17.5-3.3-26-5.9c-1-0.3-1.3-0.7-1.3-1.8c0-23.9,0-47.8,0-71.7c0-1.5,0-1.5,1.4-1.1c11.5,3.6,23.3,6.3,35.2,8.6c9.1,1.8,18.3,3.3,27.5,4.5c7.3,0.9,14.7,1.5,22.1,1.7c6.6,0.2,13.2-0.1,19.7-1.3c3.7-0.7,7.3-1.8,10.5-3.9c4.4-2.8,6.3-7,5.4-11.8c-0.4-2.3-1.8-3.9-3.7-5.1c-3.1-2-6.5-3.1-10-3.9c-10.9-2.5-21.8-5-32.7-7.4c-12-2.6-23.7-6-34.9-11.3c-12-5.7-22.6-13.3-30.5-24.1c-6.5-8.9-10.4-18.9-12.4-29.7c-1.1-5.9-1.5-11.8-1.5-17.8c0-16.2,2.9-31.7,10.8-46c8.3-15.2,20.4-26.5,35.7-34.6c11.2-5.9,23.1-9.6,35.5-11.8c7.2-1.3,14.5-2,21.8-2.4c0.5-0.2,1,0,1.4-0.1c0.5,0,1.1,0,1.6,0c0.7-0.1,1.3,0.1,2-0.1c3.4,0,6.7,0,10.1,0c0.7,0.3,1.5,0.1,2.2,0.1c0.5,0,1.1,0,1.6,0c0.5,0,0.9,0,1.4,0c6.4,0,12.8,0.5,19.1,1.2c11,1.1,22,2.5,32.9,4.4c6.9,1.2,13.8,2.5,20.7,4.2c2,0.5,2,0.6,2,2.6c0,22.5,0,45,0,67.5c0,0.1,0,0.2,0,0.4c0,1.7-0.2,1.8-1.9,1.4c-8-2-16-3.8-24.1-5.3c-9.1-1.7-18.2-3.3-27.3-4.5c-6.3-0.8-12.6-1.5-19-2c-5.5-0.4-11.1-0.4-16.7-0.2c-5.8,0.2-11.5,1.1-16.7,3.9c-3.3,1.8-5.9,4.3-6.7,8.1c-0.9,4.1,0.7,7.5,4.4,9.9c2.7,1.8,5.7,2.9,8.8,3.7c9,2.3,18,4.3,27.1,6.5c8.3,2,16.7,3.8,24.8,6.5c11.6,3.9,22.7,8.9,32.5,16.5c10.5,8.1,18.4,18.3,23,30.8c2.7,7.4,4.3,15.1,5,23c0.5,6,0.6,12,0.2,18c-1.2,16.1-5.9,31-15.5,44.1c-5.8,8-12.9,14.6-20.9,20.3c-11.1,7.7-23.4,12.8-36.4,16.2c-7.4,1.9-14.9,3.2-22.4,4c-5.2,0.6-10.4,0.8-15.5,0.8c-0.7,0-1.4,0-2.1,0c-1.4,0-2.8,0-4.2,0c-0.9,0-1.8,0-2.7,0c-1.8,0-3.6,0-5.4,0C596.9,289.1,596,289.3,595.1,289.1z"/>
        <path fill="#FACC15" d="M837.9,245.4c-0.6,1.6-0.6,3.4-0.9,5.1c-1.8,8.8-5.6,16.4-11.8,22.9c-7.4,7.9-16.5,12.7-27.2,14.1c-14.8,2-27.8-2.2-38.7-12.5c-7.4-7-12-15.7-13.6-25.8c-2.2-14.2,1.3-27,10.6-37.9c7.2-8.4,16.3-13.8,27.3-15.4c17.8-2.7,32.7,2.9,44.2,16.8c6,7.3,9.2,15.8,10,25.2c0.2,0.7,0,1.4,0.1,2.2c0,0.9,0,1.8,0,2.8c0.1,0.6-0.1,1.2,0.1,1.8C837.9,244.9,837.9,245.2,837.9,245.4z"/>
      </g>
    `;
  } else if (carrier === 'poczta') {
    const targetW = PIN_INNER_R * 1.58;
    const s = targetW / 165;
    const ox = 122.5 * s;
    const oy = 57 * s;
    badgeContent = `
      <circle cx="${PIN_CX}" cy="${PIN_CY}" r="${PIN_INNER_R}" fill="#D6192C" stroke="#BE123C" stroke-width="0.7"/>
      <g transform="translate(${PIN_CX - ox}, ${PIN_CY - oy}) scale(${s})">
        <path fill="#FFFFFF" fill-rule="evenodd" d="M134.75,45.3c-6.88,4.52-9.67,12.49-6.22,17.75c3.45,5.26,11.88,5.87,18.76,1.36c6.88-4.52,9.67-12.49,6.22-17.75C150.06,41.4,141.63,40.79,134.75,45.3z M175.76,57.17c-6.73,4.42-9.45,12.21-6.07,17.36c3.37,5.15,11.61,5.74,18.34,1.33c6.73-4.42,9.45-12.21,6.07-17.36C190.73,53.35,182.49,52.75,175.76,57.17z M125.75,34.02c-15.17,9.97-21.32,27.53-13.73,39.15c7.6,11.61,26.19,12.95,41.36,2.98c15.17-9.97,21.32-27.53,13.73-39.15C159.5,25.39,140.92,24.05,125.75,34.02z M95.74,70.51c3.15,2.44,7.84,4.24,13.68,5.19c1.99,0.32,4.09,0.48,6.26,0.47c-2.31,3.46-5.46,6.44-9.35,8.71c-13.74,8.03-30.82,6.59-38.16-3.21c-7.34-9.8-2.22-24.23,11.44-32.22c4.46-2.61,9.48-4.22,14.65-4.8c-2.33,2.45-4.14,5.43-5.28,8.86C85.51,60.97,89.55,67.24,95.74,70.51z"/>
      </g>
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PIN_W * PIN_PIXEL_RATIO}" height="${PIN_H * PIN_PIXEL_RATIO}" viewBox="0 0 ${PIN_W} ${PIN_H}">
    <defs>
      <filter id="${filterId}" x="-30%" y="-20%" width="160%" height="150%">
        <feDropShadow dx="0" dy="1.6" stdDeviation="${isSelected ? 1.8 : 1.4}" flood-color="${isSelected ? 'rgba(59,130,246,0.32)' : 'rgba(15,23,42,0.16)'}"/>
      </filter>
    </defs>
    <ellipse cx="${PIN_CX}" cy="${PIN_TIP_Y + 2}" rx="${isSelected ? 5.8 : 4.8}" ry="1.8" fill="${isSelected ? 'rgba(59,130,246,0.32)' : 'rgba(15,23,42,0.16)'}"/>
    <path d="${PIN_PATH}" fill="#FFFFFF" stroke="${isSelected ? '#3B82F6' : '#E2E8F0'}" stroke-width="${isSelected ? 2.1 : 1.05}" stroke-linejoin="round" filter="url(#${filterId})" />
    ${badgeContent}
  </svg>`;
}

/**
 * Generuje wyraźną pinezkę zbiorczą o zbalansowanym, łagodnym kontraście dla lokalizacji wieloprzewoźnikowych.
 */
function generateMultiCarrierPinSvg(carriers: CarrierId[], isSelected = false): string {
  const key = `${carriers.join('_')}_${isSelected ? 1 : 0}`;
  const filterId = `mdrop_${key}`;
  const clipId = `mclip_${key}`;

  const carrierSliceFill: Record<CarrierId, string> = {
    inpost: '#FACC15',
    dhl: `url(#mgrad_dhl_${key})`,
    orlen: '#E11D48',
    dpd: `url(#mgrad_dpd_${key})`,
    gls: '#1D4ED8',
    poczta: '#BE123C',
  };

  const count = Math.max(2, carriers.length);
  const stepAngle = (Math.PI * 2) / count;
  const startOffset = -Math.PI / 2;
  const rOut = PIN_INNER_R + 0.4;

  const slices = carriers
    .map((carrier, idx) => {
      const a0 = startOffset + idx * stepAngle;
      const a1 = a0 + stepAngle;
      const x0 = PIN_CX + rOut * Math.cos(a0);
      const y0 = PIN_CY + rOut * Math.sin(a0);
      const x1 = PIN_CX + rOut * Math.cos(a1);
      const y1 = PIN_CY + rOut * Math.sin(a1);
      const largeArc = stepAngle > Math.PI ? 1 : 0;
      const d = `M ${PIN_CX} ${PIN_CY} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${rOut} ${rOut} 0 ${largeArc} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
      return `<path d="${d}" fill="${carrierSliceFill[carrier]}" stroke="#F8FAFC" stroke-width="1.4" stroke-linejoin="round"/>`;
    })
    .join('');

  const badgeCx = 38;
  const badgeCy = 9;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PIN_W * PIN_PIXEL_RATIO}" height="${PIN_H * PIN_PIXEL_RATIO}" viewBox="0 0 ${PIN_W} ${PIN_H}">
    <defs>
      <filter id="${filterId}" x="-30%" y="-20%" width="160%" height="150%">
        <feDropShadow dx="0" dy="1.6" stdDeviation="${isSelected ? 1.8 : 1.4}" flood-color="${isSelected ? 'rgba(59,130,246,0.32)' : 'rgba(15,23,42,0.16)'}"/>
      </filter>
      <clipPath id="${clipId}">
        <circle cx="${PIN_CX}" cy="${PIN_CY}" r="${PIN_INNER_R}"/>
      </clipPath>
      <linearGradient id="mgrad_dhl_${key}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FACC15"/>
        <stop offset="56%" stop-color="#FACC15"/>
        <stop offset="60%" stop-color="#E11D48"/>
        <stop offset="100%" stop-color="#E11D48"/>
      </linearGradient>
      <linearGradient id="mgrad_dpd_${key}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#E11D48"/>
        <stop offset="48%" stop-color="#E11D48"/>
        <stop offset="52%" stop-color="#475569"/>
        <stop offset="100%" stop-color="#475569"/>
      </linearGradient>
    </defs>
    <ellipse cx="${PIN_CX}" cy="${PIN_TIP_Y + 2}" rx="${isSelected ? 5.8 : 4.8}" ry="1.8" fill="${isSelected ? 'rgba(59,130,246,0.32)' : 'rgba(15,23,42,0.16)'}"/>
    <path d="${PIN_PATH}" fill="#FFFFFF" stroke="${isSelected ? '#3B82F6' : '#CBD5E1'}" stroke-width="${isSelected ? 2.1 : 1.1}" stroke-linejoin="round" filter="url(#${filterId})" />
    <g clip-path="url(#${clipId})">${slices}</g>
    <circle cx="${PIN_CX}" cy="${PIN_CY}" r="${PIN_INNER_R}" fill="none" stroke="#E2E8F0" stroke-width="0.6"/>
    <!-- Środkowy medalion z subtelną ikoną wspólną dla paru przewoźników -->
    <circle cx="${PIN_CX}" cy="${PIN_CY}" r="10.2" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="0.7"/>
    <g transform="translate(${PIN_CX - 6}, ${PIN_CY - 6})" fill="none" stroke="#334155" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
      <polygon points="6 1.2 10.8 3.6 6 6 1.2 3.6 6 1.2" fill="#E2E8F0" stroke="#334155"/>
      <polyline points="1.2 6 6 8.4 10.8 6"/>
      <polyline points="1.2 8.4 6 10.8 10.8 8.4"/>
    </g>
    <!-- Dyskretna pigułka licznika dostępnych przewoźników w punkcie -->
    <circle cx="${badgeCx}" cy="${badgeCy}" r="7" fill="${isSelected ? '#2563EB' : '#334155'}" stroke="#FFFFFF" stroke-width="1.6"/>
    <text x="${badgeCx}" y="${badgeCy + 3.1}" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="9.2" font-weight="700">${count}</text>
  </svg>`;
}

function loadSvgImage(map: maplibregl.Map, id: string, svgStr: string): Promise<void> {
  return new Promise((resolve) => {
    if (map.hasImage(id)) {
      resolve();
      return;
    }
    const img = new Image(PIN_W * PIN_PIXEL_RATIO, PIN_H * PIN_PIXEL_RATIO);
    img.onload = () => {
      if (!map.hasImage(id)) {
        map.addImage(id, img, { pixelRatio: PIN_PIXEL_RATIO });
      }
      resolve();
    };
    img.onerror = () => resolve();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
  });
}

function resolveSvgForPinId(id: string): string | null {
  if (id.startsWith('pin-multi-')) {
    const isSelected = id.endsWith('-selected');
    const rawKey = id
      .slice('pin-multi-'.length, isSelected ? -'-selected'.length : undefined);
    const carriers = rawKey
      .split('_')
      .filter((c): c is CarrierId => VALID_CARRIERS.has(c as CarrierId));
    if (carriers.length >= 2) {
      return generateMultiCarrierPinSvg(carriers, isSelected);
    }
    return null;
  }

  const singleMatch = /^pin-(inpost|dhl|orlen|dpd|gls|poczta)(-selected)?$/.exec(id);
  if (singleMatch) {
    return generatePinSvg(singleMatch[1] as CarrierId, Boolean(singleMatch[2]));
  }
  return null;
}

function tuneDarkMapPalette(map: maplibregl.Map) {
  const setPaint = (
    layerId: string,
    prop: Parameters<maplibregl.Map['setPaintProperty']>[1],
    val: string | number
  ) => {
    if (map.getLayer(layerId)) {
      try {
        map.setPaintProperty(layerId, prop, val);
      } catch {
        // Ignoruj nieobsługiwane właściwości
      }
    }
  };

  setPaint('background', 'background-color', '#24262a');
  setPaint('landuse_residential', 'fill-color', '#292b30');
  setPaint('landuse_residential', 'fill-opacity', 0.55);
  setPaint('landuse_park', 'fill-color', '#252e29');
  setPaint('landcover_wood', 'fill-color', '#242d28');
  setPaint('water', 'fill-color', '#1c2430');
  setPaint('waterway', 'line-color', '#202a38');
  setPaint('building', 'fill-color', '#2e3036');
  setPaint('building', 'fill-outline-color', '#3a3d44');
  setPaint('aeroway-area', 'fill-color', '#282a2f');
  setPaint('highway_path', 'line-color', '#2f3238');
  setPaint('highway_minor', 'line-color', '#363940');
  setPaint('highway_major_subtle', 'line-color', '#3c4047');
  setPaint('highway_major_casing', 'line-color', 'rgba(72, 76, 84, 0.85)');
  setPaint('highway_major_inner', 'line-color', '#40444c');

  // Wyraźne, jasne etykiety ulic, dróg, dzielnic i miast w ciemnym trybie
  setPaint('highway_name_other', 'text-color', '#d6dae0');
  setPaint('highway_name_other', 'text-halo-color', 'rgba(24, 25, 28, 0.92)');
  setPaint('highway_name_other', 'text-halo-width', 1.6);

  setPaint('highway_name_motorway', 'text-color', '#e8eaed');
  setPaint('highway_name_motorway', 'text-halo-color', 'rgba(24, 25, 28, 0.92)');
  setPaint('highway_name_motorway', 'text-halo-width', 1.6);

  setPaint('water_name', 'text-color', '#8ab4e8');
  setPaint('water_name', 'text-halo-color', 'rgba(24, 25, 28, 0.88)');

  for (const id of ['place_other', 'place_suburb', 'place_village']) {
    setPaint(id, 'text-color', '#c6cbd2');
    setPaint(id, 'text-halo-color', 'rgba(24, 25, 28, 0.9)');
  }
  for (const id of ['place_town', 'place_city', 'place_city_large']) {
    setPaint(id, 'text-color', '#e8eaed');
    setPaint(id, 'text-halo-color', 'rgba(24, 25, 28, 0.92)');
  }
  for (const id of ['place_state', 'place_country_other', 'place_country_minor', 'place_country_major']) {
    setPaint(id, 'text-color', '#b2b8c0');
    setPaint(id, 'text-halo-color', 'rgba(24, 25, 28, 0.9)');
  }
}

function createGeoJSONCircle(center: [number, number], radiusInMeters: number, points = 48): GeoJSON.Feature<GeoJSON.Polygon> {
  const [lng, lat] = center;
  const coords: [number, number][] = [];
  const km = Math.max(radiusInMeters, 5) / 1000;
  const distanceX = km / (111.32 * Math.cos((lat * Math.PI) / 180));
  const distanceY = km / 110.574;

  for (let i = 0; i < points; i++) {
    const theta = (i / points) * (2 * Math.PI);
    const x = distanceX * Math.cos(theta);
    const y = distanceY * Math.sin(theta);
    coords.push([lng + x, lat + y]);
  }
  coords.push(coords[0]);
  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: [coords] },
  };
}

export const MapView: React.FC<MapViewProps> = React.memo(({
  points,
  groupedIndex,
  selectedPoint,
  onSelectPoint,
  userLocation,
  cameraTarget,
  leftPadding = 0,
  bottomPadding = 0,
  topPadding = 40,
  onLocateUser,
  isLocating = false,
  mobileSheetState = 'collapsed',
  isDark = false,
  onToggleDark,
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const pendingImagesRef = useRef<Map<string, Promise<void>>>(new Map());
  const [mapLoaded, setMapLoaded] = useState(false);
  const [styleVersion, setStyleVersion] = useState(0);
  const [isSatellite, setIsSatellite] = useState(false);

  const onSelectPointRef = useRef(onSelectPoint);
  onSelectPointRef.current = onSelectPoint;
  const paddingRef = useRef({ left: leftPadding, bottom: bottomPadding, top: topPadding });
  paddingRef.current = { left: leftPadding, bottom: bottomPadding, top: topPadding };
  const effectiveDarkMap = isDark && !isSatellite;
  const isDarkRef = useRef(effectiveDarkMap);
  isDarkRef.current = effectiveDarkMap;
  const appliedDarkRef = useRef(effectiveDarkMap);
  const isSatelliteRef = useRef(isSatellite);
  isSatelliteRef.current = isSatellite;
  const selectedPointRef = useRef(selectedPoint);
  selectedPointRef.current = selectedPoint;
  const userLocationRef = useRef(userLocation);
  userLocationRef.current = userLocation;
  const clickListenersAttachedRef = useRef(false);

  const activeGroupedIndex = useMemo(
    () => groupedIndex ?? buildSpatialPointGroups(points),
    [groupedIndex, points]
  );
  const groupedIndexRef = useRef(activeGroupedIndex);
  groupedIndexRef.current = activeGroupedIndex;

  // Inicjalizacja mapy MapLibre GL JS v6
  useEffect(() => {
    ensurePmtilesProtocol();
    if (!mapContainer.current) return;

    const baseUrl = import.meta.env.BASE_URL || '/';
    const styleUrl = isDarkRef.current
      ? 'https://tiles.openfreemap.org/styles/dark'
      : `${baseUrl}style/positron-pl.json`;
    appliedDarkRef.current = isDarkRef.current;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: styleUrl,
      center: [19.1451, 51.9194],
      zoom: 6,
      minZoom: 5,
      maxZoom: 19,
      maxBounds: [
        [13.5, 48.5],
        [24.8, 55.2],
      ],
      attributionControl: false,
    });

    const navControl = new maplibregl.NavigationControl({ showCompass: true });
    map.addControl(navControl, 'bottom-right');

    const attribControl = new maplibregl.AttributionControl({ compact: true });
    map.addControl(attribControl, 'bottom-right');

    const scaleControl = new maplibregl.ScaleControl({ maxWidth: 120, unit: 'metric' });
    map.addControl(scaleControl, 'bottom-left');

    const localizeControls = () => {
      if (!mapContainer.current) return;
      const zoomIn = mapContainer.current.querySelector('.maplibregl-ctrl-zoom-in');
      if (zoomIn) {
        zoomIn.setAttribute('aria-label', 'Przybliż mapę');
        zoomIn.setAttribute('title', 'Przybliż mapę');
      }
      const zoomOut = mapContainer.current.querySelector('.maplibregl-ctrl-zoom-out');
      if (zoomOut) {
        zoomOut.setAttribute('aria-label', 'Oddal mapę');
        zoomOut.setAttribute('title', 'Oddal mapę');
      }
      const compass = mapContainer.current.querySelector('.maplibregl-ctrl-compass');
      if (compass) {
        compass.setAttribute('aria-label', 'Zresetuj obrót na północ');
        compass.setAttribute('title', 'Zresetuj obrót na północ');
      }
    };

    map.on('load', async () => {
      localizeControls();
      if (isDarkRef.current) {
        tuneDarkMapPalette(map);
      }

      // Dynamiczne rozwiązywanie ikon pinezek wieloprzewoźnikowych w MapLibre GL JS v6
      map.setMissingStyleImageResolver(async (id: string) => {
        if (map.hasImage(id)) return;
        const existing = pendingImagesRef.current.get(id);
        if (existing) {
          await existing;
          return;
        }
        const svgStr = resolveSvgForPinId(id);
        if (!svgStr) return;

        const task = loadSvgImage(map, id, svgStr).finally(() => {
          pendingImagesRef.current.delete(id);
        });
        pendingImagesRef.current.set(id, task);
        await task;
      });

      // Wstępne załadowanie bazowych ikon 2x HiDPI dla pojedynczych sieci kurierskich
      const carriers: CarrierId[] = ['inpost', 'dhl', 'orlen', 'dpd', 'gls', 'poczta'];
      await Promise.all(
        carriers.flatMap((c) => [
          loadSvgImage(map, `pin-${c}`, generatePinSvg(c, false)),
          loadSvgImage(map, `pin-${c}-selected`, generatePinSvg(c, true)),
        ])
      );

      // Dodaj źródło kafelków satelitarnych (ESRI World Imagery)
      if (!map.getSource('esri-satellite-source')) {
        map.addSource('esri-satellite-source', {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          maxzoom: 19,
          attribution: 'Tiles &copy; Esri',
        });
      }

      if (!map.getLayer('satellite-layer')) {
        const beforeLabel = map.getLayer('label_country_1')
          ? 'label_country_1'
          : map.getStyle()?.layers?.find((l) => l.type === 'symbol')?.id;
        map.addLayer(
          {
            id: 'satellite-layer',
            type: 'raster',
            source: 'esri-satellite-source',
            layout: { visibility: isSatelliteRef.current ? 'visible' : 'none' },
            paint: { 'raster-opacity': 1 },
          },
          beforeLabel
        );
      }

      setMapLoaded(true);
      map.resize();
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => map.resize());
    resizeObserver.observe(mapContainer.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
    };
  }, []);

  // Przełączanie stylu mapy (Jasny / Ciemny) — przy widoku satelitarnym zawsze używamy czystej bazy pod satelitę,
  // aby ciemne warstwy wektorowe nie nawarstwiały się na zdjęcia satelitarne
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || appliedDarkRef.current === effectiveDarkMap) return;
    appliedDarkRef.current = effectiveDarkMap;

    const baseUrl = import.meta.env.BASE_URL || '/';
    const nextStyle = effectiveDarkMap
      ? 'https://tiles.openfreemap.org/styles/dark'
      : `${baseUrl}style/positron-pl.json`;

    map.once('style.load', async () => {
      if (effectiveDarkMap) {
        tuneDarkMapPalette(map);
      }
      const carriers: CarrierId[] = ['inpost', 'dhl', 'orlen', 'dpd', 'gls', 'poczta'];
      await Promise.all(
        carriers.flatMap((c) => [
          loadSvgImage(map, `pin-${c}`, generatePinSvg(c, false)),
          loadSvgImage(map, `pin-${c}-selected`, generatePinSvg(c, true)),
        ])
      );

      if (!map.getSource('esri-satellite-source')) {
        map.addSource('esri-satellite-source', {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          maxzoom: 19,
          attribution: 'Tiles &copy; Esri',
        });
      }

      if (!map.getLayer('satellite-layer')) {
        const beforeLabel = map.getLayer('label_country_1')
          ? 'label_country_1'
          : map.getStyle()?.layers?.find((l) => l.type === 'symbol')?.id;
        map.addLayer(
          {
            id: 'satellite-layer',
            type: 'raster',
            source: 'esri-satellite-source',
            layout: { visibility: isSatelliteRef.current ? 'visible' : 'none' },
            paint: { 'raster-opacity': 1 },
          },
          beforeLabel
        );
      }

      setStyleVersion((v) => v + 1);
    });

    map.setStyle(nextStyle);
  }, [effectiveDarkMap, mapLoaded]);

  // Przełączanie warstwy Satelita / Wektorowa
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;
    if (map.getLayer('satellite-layer')) {
      map.setLayoutProperty('satellite-layer', 'visibility', isSatellite ? 'visible' : 'none');
    }
  }, [isSatellite, mapLoaded, styleVersion]);

  // Warstwy punktów, klastrów, pinezek pojedynczych oraz punktów zbiorczych wielu przewoźników
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    const groups = activeGroupedIndex.groups;
    const groupCount = groups.length;
    const features = new Array<GeoJSON.Feature>(groupCount);
    for (let i = 0; i < groupCount; i++) {
      const group = groups[i];
      features[i] = {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [group.lng, group.lat],
        },
        properties: {
          id: group.groupId,
          iconImage: group.isMultiCarrier
            ? `pin-multi-${group.carrierKey}`
            : `pin-${group.primaryPoint.carrier}`,
          labelText: group.isMultiCarrier
            ? `${group.carriers.length} sieci`
            : group.primaryPoint.code,
        },
      };
    }

    const geojsonData: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features,
    };

    if (map.getSource('parcel-points')) {
      (map.getSource('parcel-points') as maplibregl.GeoJSONSource).setData(geojsonData);
    } else {
      map.addSource('parcel-points', {
        type: 'geojson',
        data: geojsonData,
        cluster: true,
        clusterMaxZoom: 13,
        clusterRadius: 50,
      });

      // Klastry w tonacji błękitu i fioletu
      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'parcel-points',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': [
            'step',
            ['get', 'point_count'],
            '#3B82F6', // 2-9: błękit
            10,
            '#2563EB', // 10-49: kobalt
            50,
            '#4F46E5', // 50-199: indygo
            200,
            '#6366F1', // 200-999: fiolet
            1000,
            '#1D4ED8', // 1000+: głęboki granat
          ],
          'circle-radius': [
            'step',
            ['get', 'point_count'],
            15,
            10,
            19,
            50,
            23,
            200,
            27,
            1000,
            32,
          ],
          'circle-stroke-width': 3,
          'circle-stroke-color': '#ffffff',
          'circle-opacity': 0.95,
        },
      });

      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'parcel-points',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-font': ['Noto Sans Bold'],
          'text-size': [
            'step',
            ['get', 'point_count'],
            11,
            10,
            12,
            200,
            13,
          ],
        },
        paint: {
          'text-color': '#ffffff',
        },
      });

      // Czytelne podpisy kodów / liczby sieci (umieszczone przed warstwą pinezek, aby w MapLibre nie rysowały się na ikonach)
      map.addLayer({
        id: 'unclustered-point-label',
        type: 'symbol',
        source: 'parcel-points',
        filter: ['!', ['has', 'point_count']],
        minzoom: 16,
        layout: {
          'text-field': ['get', 'labelText'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 10.5,
          'text-offset': [0, 0.35],
          'text-anchor': 'top',
          'text-padding': 6,
          'text-allow-overlap': false,
          'text-optional': true,
        },
        paint: {
          'text-color': effectiveDarkMap ? '#E8EAED' : '#334155',
          'text-halo-color': effectiveDarkMap ? 'rgba(32,33,36,0.92)' : 'rgba(255,255,255,0.92)',
          'text-halo-width': 2.2,
          'text-halo-blur': 0.5,
        },
      });

      // Pinezki punktów oraz zbiorczych punktów wielu przewoźników (zoom >= 13)
      map.addLayer({
        id: 'unclustered-point-pin',
        type: 'symbol',
        source: 'parcel-points',
        filter: ['!', ['has', 'point_count']],
        layout: {
          'icon-image': ['get', 'iconImage'],
          'icon-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            12,
            0.78,
            14,
            0.92,
            16,
            1.02,
            18,
            1.15,
          ],
          'icon-anchor': 'bottom',
          'icon-allow-overlap': true,
        },
      });

      if (!clickListenersAttachedRef.current) {
        clickListenersAttachedRef.current = true;
        // Kliknięcie w klaster rozbija go do szczegółowych punktów
        map.on('click', 'clusters', (e: maplibregl.MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
          const features = map.queryRenderedFeatures(e.point, { layers: ['clusters'] });
          const clusterId = features[0]?.properties?.cluster_id;
          const source = map.getSource('parcel-points') as maplibregl.GeoJSONSource;

          source.getClusterExpansionZoom(clusterId).then((zoom: number) => {
            const coordinates = (features[0].geometry as GeoJSON.Point).coordinates;
            map.easeTo({
              center: [coordinates[0], coordinates[1]],
              zoom: zoom || map.getZoom() + 2,
              padding: {
                left: paddingRef.current.left,
                bottom: paddingRef.current.bottom,
                top: paddingRef.current.top,
                right: 16,
              },
            });
          });
        });

        // Kliknięcie w pinezkę lub punkt zbiorczy wybiera punkt bez poruszania kamery
        map.on('click', 'unclustered-point-pin', (e: maplibregl.MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
          if (!e.features || e.features.length === 0) return;
          const groupId = e.features[0].properties?.id;
          const group = groupedIndexRef.current.byGroupId.get(groupId);
          if (group) {
            onSelectPointRef.current(group.primaryPoint);
          }
        });

        // Kliknięcie w puste tło mapy zamyka szczegóły
        map.on('click', (e) => {
          const checkLayers = ['clusters', 'unclustered-point-pin', 'unclustered-point-label', 'selected-point-pin'].filter((id) => map.getLayer(id));
          const features = map.queryRenderedFeatures(e.point, {
            layers: checkLayers,
          });
          if (features.length === 0) {
            onSelectPointRef.current(null);
          }
        });

        map.on('mouseenter', 'clusters', () => (map.getCanvas().style.cursor = 'pointer'));
        map.on('mouseleave', 'clusters', () => (map.getCanvas().style.cursor = ''));
        map.on('mouseenter', 'unclustered-point-pin', () => (map.getCanvas().style.cursor = 'pointer'));
        map.on('mouseleave', 'unclustered-point-pin', () => (map.getCanvas().style.cursor = ''));
      }
    }
  }, [activeGroupedIndex, mapLoaded, styleVersion, effectiveDarkMap]);

  // Subtelne wyróżnienie wybranego punktu lub punktu zbiorczego (bez skakania kamery i bez powiększania)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    if (selectedPoint) {
      const selectedGroup = activeGroupedIndex.groupByPointId.get(selectedPoint.id);
      const isMulti = Boolean(selectedGroup?.isMultiCarrier);
      const lng = selectedGroup ? selectedGroup.lng : selectedPoint.lng;
      const lat = selectedGroup ? selectedGroup.lat : selectedPoint.lat;
      const selectedIconImage =
        isMulti && selectedGroup
          ? `pin-multi-${selectedGroup.carrierKey}-selected`
          : `pin-${selectedPoint.carrier}-selected`;

      const selectedGeoJSON: GeoJSON.FeatureCollection = {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: {
              id: selectedPoint.id,
              carrier: selectedPoint.carrier,
              code: selectedPoint.code,
              iconImage: selectedIconImage,
            },
            geometry: {
              type: 'Point',
              coordinates: [lng, lat],
            },
          },
        ],
      };

      if (map.getSource('selected-point-source')) {
        (map.getSource('selected-point-source') as maplibregl.GeoJSONSource).setData(selectedGeoJSON);
      } else {
        map.addSource('selected-point-source', {
          type: 'geojson',
          data: selectedGeoJSON,
        });
        map.addLayer({
          id: 'selected-point-pin',
          type: 'symbol',
          source: 'selected-point-source',
          layout: {
            'icon-image': ['get', 'iconImage'],
            'icon-size': [
              'interpolate',
              ['linear'],
              ['zoom'],
              12,
              0.78,
              14,
              0.92,
              16,
              1.02,
              18,
              1.15,
            ],
            'icon-anchor': 'bottom',
            'icon-allow-overlap': true,
            'icon-ignore-placement': false,
          },
        });

        map.on('mouseenter', 'selected-point-pin', () => (map.getCanvas().style.cursor = 'pointer'));
        map.on('mouseleave', 'selected-point-pin', () => (map.getCanvas().style.cursor = ''));
      }
    } else {
      if (map.getSource('selected-point-source')) {
        (map.getSource('selected-point-source') as maplibregl.GeoJSONSource).setData({
          type: 'FeatureCollection',
          features: [],
        });
      }
    }
  }, [selectedPoint, activeGroupedIndex, mapLoaded, styleVersion]);

  // Reagowanie na bezpośrednie polecenie wycentrowania kamery
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !cameraTarget) return;

    map.flyTo({
      center: [cameraTarget.lng, cameraTarget.lat],
      zoom: cameraTarget.zoom ?? 16,
      padding: {
        left: paddingRef.current.left,
        bottom: paddingRef.current.bottom,
        top: paddingRef.current.top,
        right: 24,
      },
      duration: 420,
    });
  }, [cameraTarget, mapLoaded]);

  // Znacznik pozycji GPS użytkownika i okrąg dokładności
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    if (
      userLocation &&
      userLocation.lat >= 48 &&
      userLocation.lat <= 56 &&
      userLocation.lng >= 13 &&
      userLocation.lng <= 26
    ) {
      if (!userMarkerRef.current) {
        const root = document.createElement('div');
        root.className = 'user-gps-marker-root relative flex items-center justify-center pointer-events-none';
        root.style.width = '24px';
        root.style.height = '24px';

        const aura = document.createElement('div');
        aura.className = 'absolute w-6 h-6 rounded-full bg-blue-500/25 pointer-events-none';

        const dot = document.createElement('div');
        dot.className =
          'relative w-[18px] h-[18px] bg-[#007AFF] rounded-full border-[2.5px] border-white shadow-[0_2px_8px_rgba(0,122,255,0.6)] flex items-center justify-center';

        const pip = document.createElement('div');
        pip.className = 'w-1.5 h-1.5 bg-white rounded-full shadow-xs';
        dot.appendChild(pip);

        root.appendChild(aura);
        root.appendChild(dot);

        userMarkerRef.current = new maplibregl.Marker({
          element: root,
          anchor: 'center',
        });
      }
      userMarkerRef.current.setLngLat([userLocation.lng, userLocation.lat]);
      userMarkerRef.current.addTo(map);

      const accuracyRadius =
        userLocation.accuracy && userLocation.accuracy > 5
          ? Math.min(userLocation.accuracy, 250)
          : 20;
      const circleFeature = createGeoJSONCircle(
        [userLocation.lng, userLocation.lat],
        accuracyRadius
      );

      if (map.getSource('user-accuracy-source')) {
        (map.getSource('user-accuracy-source') as maplibregl.GeoJSONSource).setData(circleFeature);
      } else {
        map.addSource('user-accuracy-source', {
          type: 'geojson',
          data: circleFeature,
        });
        const beforeLayer = map.getLayer('clusters') ? 'clusters' : undefined;
        map.addLayer(
          {
            id: 'user-accuracy-layer-fill',
            type: 'fill',
            source: 'user-accuracy-source',
            paint: {
              'fill-color': '#007AFF',
              'fill-opacity': 0.1,
            },
          },
          beforeLayer
        );
        map.addLayer(
          {
            id: 'user-accuracy-layer-stroke',
            type: 'line',
            source: 'user-accuracy-source',
            paint: {
              'line-color': '#007AFF',
              'line-width': 1.5,
              'line-opacity': 0.35,
            },
          },
          beforeLayer
        );
      }
    } else {
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
      }
      if (map.getSource('user-accuracy-source')) {
        (map.getSource('user-accuracy-source') as maplibregl.GeoJSONSource).setData({
          type: 'FeatureCollection',
          features: [],
        });
      }
    }
  }, [userLocation, mapLoaded, styleVersion]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#e5e7eb] dark:bg-[#202124]">
      <div ref={mapContainer} className="w-full h-full" />

      {/* 1. Desktop: Przełącznik motywu bezpośrednio nad przełącznikiem Mapa / Satelita (prawy górny róg) */}
      <div className="hidden md:flex flex-col items-end gap-2 absolute top-3.5 right-3.5 z-10 pointer-events-none">
        {onToggleDark && (
          <button
            type="button"
            onClick={onToggleDark}
            aria-label={isDark ? 'Przełącz na jasny motyw' : 'Przełącz na ciemny motyw'}
            title={isDark ? 'Jasny motyw' : 'Ciemny motyw'}
            className="pointer-events-auto h-9 px-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md hover:bg-white dark:hover:bg-slate-800 rounded-xl shadow-sm border border-slate-200/85 dark:border-slate-700/85 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>Jasny</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                <span>Ciemny</span>
              </>
            )}
          </button>
        )}

        <div
          role="group"
          aria-label="Tryb widoku mapy"
          className="flex items-center bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-xl p-1 shadow-sm border border-slate-200/85 dark:border-slate-700/85 text-xs font-semibold pointer-events-auto"
        >
          <button
            type="button"
            onClick={() => setIsSatellite(false)}
            aria-pressed={!isSatellite}
            className={`h-8 px-3 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              !isSatellite
                ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5 stroke-[1.8]" aria-hidden="true" />
            <span>Mapa</span>
          </button>
          <button
            type="button"
            onClick={() => setIsSatellite(true)}
            aria-pressed={isSatellite}
            className={`h-8 px-3 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              isSatellite
                ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Globe className="w-3.5 h-3.5 stroke-[1.8]" aria-hidden="true" />
            <span>Satelita</span>
          </button>
        </div>
      </div>

      {/* 2. Desktop: Szybki przycisk GPS nad kontrolkami zoomu w prawym dolnym rogu */}
      {onLocateUser && (
        <button
          type="button"
          onClick={onLocateUser}
          disabled={isLocating}
          aria-label="Wycentruj mapę na mojej lokalizacji GPS"
          title="Moja lokalizacja GPS"
          className="hidden md:flex absolute bottom-[138px] right-[10px] z-10 w-[30px] h-[30px] bg-white dark:bg-slate-900/95 hover:bg-slate-50 dark:hover:bg-slate-800 active:bg-slate-100 text-slate-700 dark:text-slate-200 rounded-lg shadow-sm border border-slate-200/90 dark:border-slate-700/85 items-center justify-center transition-colors cursor-pointer disabled:opacity-60 pointer-events-auto"
        >
          {isLocating ? (
            <Loader2 className="w-4 h-4 text-blue-600 dark:text-blue-400 animate-spin" aria-hidden="true" />
          ) : (
            <Crosshair
              className={`w-4 h-4 ${userLocation ? 'text-blue-600 dark:text-blue-400' : 'text-slate-700 dark:text-slate-200'}`}
              aria-hidden="true"
            />
          )}
        </button>
      )}

      {/* 3. Desktop: Dyskretna pigułka liczby punktów w lewym dolnym rogu */}
      <div className="hidden md:flex absolute bottom-9 left-2.5 z-10 h-8 items-center gap-1.5 bg-white/92 dark:bg-slate-900/92 backdrop-blur-md px-3 rounded-lg shadow-xs border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold text-slate-700 dark:text-slate-200 pointer-events-none tabular-nums">
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        <span>{points.length.toLocaleString('pl-PL')} punktów</span>
      </div>

      {/* 4. Mobile: Pływające kontrolki mapy (Warstwa satelitarna + GPS) po prawej ponad arkuszem */}
      <div
        className={`md:hidden fixed right-3 z-20 flex flex-col gap-2 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          mobileSheetState === 'full'
            ? 'opacity-0 pointer-events-none translate-y-3'
            : 'opacity-100 pointer-events-auto'
        }`}
        style={{
          bottom:
            mobileSheetState === 'half'
              ? 'calc(60px + min(50dvh, 430px) + 12px + env(safe-area-inset-bottom, 0px))'
              : 'calc(60px + 74px + 12px + env(safe-area-inset-bottom, 0px))',
        }}
      >
        {onToggleDark && (
          <button
            type="button"
            onClick={onToggleDark}
            aria-label={isDark ? 'Przełącz na jasny motyw' : 'Przełącz na ciemny motyw'}
            title={isDark ? 'Jasny motyw' : 'Ciemny motyw'}
            className="touch-target w-11 h-11 bg-white/96 dark:bg-slate-900/95 backdrop-blur-md text-slate-700 dark:text-slate-200 border border-slate-200/85 dark:border-slate-700/85 hover:bg-white dark:hover:bg-slate-800 rounded-xl shadow-[0_4px_16px_rgba(15,23,42,0.12)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.45)] flex items-center justify-center transition-colors cursor-pointer"
          >
            {isDark ? (
              <Sun className="w-5 h-5 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => setIsSatellite((prev) => !prev)}
          aria-label={isSatellite ? 'Przełącz na widok mapy' : 'Przełącz na widok satelity'}
          aria-pressed={isSatellite}
          title={isSatellite ? 'Widok mapy' : 'Widok satelitarny'}
          className={`touch-target w-11 h-11 rounded-xl shadow-[0_4px_16px_rgba(15,23,42,0.12)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.45)] border flex items-center justify-center transition-colors cursor-pointer ${
            isSatellite
              ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-500/40'
              : 'bg-white/96 dark:bg-slate-900/95 backdrop-blur-md text-slate-700 dark:text-slate-200 border-slate-200/85 dark:border-slate-700/85 hover:bg-white dark:hover:bg-slate-800'
          }`}
        >
          <Layers className="w-5 h-5" aria-hidden="true" />
        </button>

        {onLocateUser && (
          <button
            type="button"
            onClick={onLocateUser}
            disabled={isLocating}
            aria-label="Moja lokalizacja GPS"
            title="Moja lokalizacja GPS"
            className="touch-target w-11 h-11 bg-white/96 dark:bg-slate-900/95 backdrop-blur-md active:bg-slate-50 dark:active:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl shadow-[0_4px_16px_rgba(15,23,42,0.12)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.45)] border border-slate-200/85 dark:border-slate-700/85 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60"
          >
            {isLocating ? (
              <Loader2 className="w-5 h-5 text-blue-600 dark:text-blue-400 animate-spin" aria-hidden="true" />
            ) : (
              <Crosshair
                className={`w-5 h-5 ${userLocation ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-700 dark:text-slate-200'}`}
                aria-hidden="true"
              />
            )}
          </button>
        )}
      </div>
    </div>
  );
});

MapView.displayName = 'MapView';
