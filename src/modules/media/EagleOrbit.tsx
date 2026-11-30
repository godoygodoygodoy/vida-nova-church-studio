import { useEffect, useRef, useState } from "react";
import { AmbientLight, Box3, DirectionalLight, Group, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import eagleUrl from "../../../assets/3d/vida_nova_aguia.glb?url";
export function EagleOrbit(){
 const canvas=useRef<HTMLCanvasElement>(null); const [failed,setFailed]=useState(false);
 useEffect(()=>{const el=canvas.current;if(!el)return;let renderer:WebGLRenderer;
 try{renderer=new WebGLRenderer({canvas:el,alpha:true,antialias:true});}catch{setFailed(true);return;}
 const scene=new Scene(),camera=new PerspectiveCamera(34,1,.1,100),root=new Group();camera.position.set(0,0,5.2);scene.add(root,new AmbientLight(0xffffff,2.1));
 const key=new DirectionalLight(0xffffff,3.2);key.position.set(3,4,5);scene.add(key);const fill=new DirectionalLight(0xb48cff,1.6);fill.position.set(-4,-2,2);scene.add(fill);
 let model:Group|undefined,frame=0,active=true;
 new GLTFLoader().load(eagleUrl,g=>{if(!active)return;model=g.scene;const bounds=new Box3().setFromObject(model),center=bounds.getCenter(new Vector3()),size=bounds.getSize(new Vector3()).length();if(!size){setFailed(true);return;}model.scale.setScalar(3/size);model.position.copy(center.multiplyScalar(-3/size));root.add(model);const draw=()=>{if(!active)return;root.rotation.y+=.0025;renderer.render(scene,camera);frame=requestAnimationFrame(draw);};draw();},undefined,()=>{if(active)setFailed(true);});
 const resize=()=>{const w=el.clientWidth||190,h=el.clientHeight||190;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(el);resize();
 return()=>{active=false;cancelAnimationFrame(frame);observer.disconnect();model?.traverse(o=>{const m=o as typeof o&{geometry?:{dispose():void};material?:unknown};m.geometry?.dispose();for(const mat of(Array.isArray(m.material)?m.material:[m.material]))if(mat&&typeof mat==="object"&&"dispose"in mat)(mat as{dispose():void}).dispose();});renderer.dispose();renderer.forceContextLoss();};
 },[]);
 return <div className="welcome-eagle-wrap" aria-label="Águia tridimensional do VNCS"><div className="decoration-orbit orbit-one"/><div className="decoration-orbit orbit-two"/><div className="decoration-orbit orbit-three"/><canvas ref={canvas} className="welcome-eagle"/>{failed&&<span className="eagle-fallback">VN</span>}</div>;
}