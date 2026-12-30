import * as T from 'three';
import {detailFinishes} from './coach-surface.mjs';
export const paints=[
  ['铱银',0xc7cacc,.629],['曜石黑',0x212932,.48],['宝石蓝',0x1b436e,.57],['锆英红',0xaa1821,.53],['瓷白',0xf0f0ed,.21]
];
export function coachMaterials(){
  const set={};
  function mat(name,color,metalness,roughness,extra={}){
    const Type='clearcoat' in extra?T.MeshPhysicalMaterial:T.MeshStandardMaterial;
    set[name]=new Type({name,side:T.DoubleSide,color,metalness,roughness,...extra});
  }
  mat('paint',paints[0][1],paints[0][2],.259,{clearcoat:.96,clearcoatRoughness:.091});
  mat('jamb',0x6a7177,.48,.32);mat('frit',0x26313b,.08,.49,{envMapIntensity:.43});
  const glass={transparent:true,forceSinglePass:true,clearcoat:.33,clearcoatRoughness:.096};
  mat('glazing',0x172026,.49,.123,{...glass,opacity:.957,clearcoat:.56,clearcoatRoughness:.066,envMapIntensity:.87});
  mat('windshield',0x74828b,.185,.165,{...glass,opacity:.791,clearcoat:.48,clearcoatRoughness:.114,envMapIntensity:.857});
  mat('privacy',0x0b1014,.55,.131,{...glass,opacity:.981,clearcoat:.52});
  mat('panorama',0x112027,.43,.13,{clearcoat:.72,clearcoatRoughness:.07});
  const trace={transparent:true,depthWrite:false,forceSinglePass:true};
  mat('sweep',0x469295,.06,.63,{...trace,opacity:.109});
  mat('sweepEdge',0x215b65,.09,.49,{...trace,opacity:.57});
  mat('lens',0x657180,.49,.095,{transparent:true,depthWrite:false,opacity:.213,clearcoat:1,clearcoatRoughness:.05});
  mat('piano',0x101519,.24,.156,{clearcoat:.5,clearcoatRoughness:.12});
  mat('void',0x040709,.02,.91);mat('rubber',0x111315,.03,.76);mat('tyre',0x101113,.025,.722);
  mat('barrel',0x10161b,.41,.52);
  mat('polymer',0xc3c7bf,.016,.528);
  mat('trim',0x232831,.14,.47);mat('graphite',0x333b43,.56,.36);mat('smoke',0x252a31,.7,.18);
  mat('chrome',0xedf1f4,.976,.094);mat('machined',0xacb0b4,.925,.236);mat('alloy',0xbfc4ca,.878,.256);mat('steel',0x6c7a86,.8,.33);
  mat('threadSteel',0xadb5be,.84,.31,{vertexColors:true});
  mat('letter',0xe2edf3,.98,.11);mat('emboss',0x292b2d,.019,.7);
  mat('index',0xe2a041,.44,.29);mat('friction',0x84909c,.83,.293);
  mat('glassMirror',0xb6c5d2,.98,.069);mat('ceramic',0xe4eaef,.18,.3);
  mat('hide',0x202126,.015,.56);mat('leather',0x723f26,.025,.59);mat('seam',0xb07a50,.011,.59);
  mat('textile',0x222329,0,.9);mat('wood',0x4c2b1c,.04,.39,{clearcoat:.54,clearcoatRoughness:.21});
  mat('meshGrid',0x34383d,.11,.58);mat('seatInsert',0x6f3d25,.025,.614);
  mat('honey',0xa36328,.72,.269);mat('copper',0xbc7947,.75,.3);mat('walnut',0x522c22,.14,.37);
  mat('red',0xc12616,.2,.26);mat('ruby',0x720408,.32,.18,{clearcoat:1,clearcoatRoughness:.1});
  mat('rearLed',0xdf0b11,.24,.21,{emissive:0xfd0b02,emissiveIntensity:.25});
  mat('dayLed',0xe9f7ff,.21,.18,{emissive:0xc8eaff,emissiveIntensity:.35});
  mat('projector',0x171d24,.83,.093,{emissive:0xcfeaff,emissiveIntensity:.008,clearcoat:1,clearcoatRoughness:.08});
  mat('blue',0x2273a6,.12,.42);mat('amber',0xf59322,.23,.38);mat('teal',0x198781,.42,.36);
  mat('dials',0xa4d5ed,.28,.23,{emissive:0x69c5fb,emissiveIntensity:.44});
  detailFinishes(set);return set;
}
export function finishPaint(m,index){
  const [,color,metalness]=paints[index];
  m.paint.color.setHex(color);m.paint.metalness=metalness;
  m.paint.roughness=index===0?.259:.198;
  m.jamb.color.copy(m.paint.color).multiplyScalar(.43);
}
