// A visible shell is often not the part that explains it in the mechanical
// catalogue. Name the surface under the pointer, then link the related part.
const item=(name,role)=>({name,role});
const head=side=>item(side+'前照灯','反射碗收集光线，透镜控制照明方向；上沿亮带用于识别车身轮廓。');
const rear=(side,area)=>item(side+'后灯 · '+area,'尾灯表示位置，制动灯提醒后车减速。灯组分成随尾门和留在车身上的两段。');
const mirror=side=>item(side+'外后视镜','镜面提供车侧和后方视野；外壳固定在前门上，门开时两者一起转动。');
const frontSeat=title=>item(title,'坐垫和靠背承托身体，滑轨调节前后位置，头枕限制头部相对躯干的后移。');
const backSeat=title=>item(title,'坐垫、靠背和头枕支承乘员。这里按三个坐位区分，不代表三个独立的座椅总成。');
export const features={
  frontBumper:item('前保险杠外罩','外罩形成车头表面，让气流经下部开口进入冷却模块；承力横梁在外罩后面。'),
  rearBumper:item('后保险杠外罩','覆盖车尾下部，和内部吸能件、横梁作用不同。底部亮框是排气出口饰件。'),
  grille:item('进气格栅与双横幅','开放的网格让空气进入前端换热器，并拦截较大的异物。发动机进气另有滤清器。'),
  headlampL:head('左'),headlampR:head('右'),
  lampOuterL:rear('左','侧围'),lampOuterR:rear('右','侧围'),lampInnerL:rear('左','尾门'),lampInnerR:rear('右','尾门'),
  mirrorL:mirror('左'),mirrorR:mirror('右'),
  cowl:item('前风挡下盖板','这块带格栅的盖板固定在车身前围，遮护下方的雨刮机构和进风区域。抬起机舱盖时它不跟着动。'),
  blade:item('前雨刮臂与刮片','摇臂使刮臂往复摆动，胶条随风挡曲面弯曲并刮走水膜。选择「雨刮连杆」可以对照下面的驱动机构。'),
  rearBlade:{...item('后窗刮臂与刮片','后窗单臂绕尾门上的支点往复扫过玻璃，随尾门一起抬起。前风挡的双臂连杆是另一套机构。'),compare:'对照前雨刮'},
  hoodHinge:item('机舱盖后铰链','连接机舱盖与车身，限制盖板运动轨迹。模型中两侧轴套绕同一条横向轴线转动；实车铰链几何可能不同。'),
  hoodProp:item('机舱盖撑杆','伸缩杆两端分别连接车身和机舱盖，用轴向推力辅助抬升。铰链决定运动方向，撑杆主要承担载荷。'),
  windscreen:item('前风挡玻璃','挡风并提供前方视野。上沿深色陶瓷印刷带可遮住粘接区域，保护胶层免受紫外线照射；下缘收集雨水。'),
  innerMirror:item('内后视镜与上支座','把后风挡方向的景象反射给驾驶者，调节角度可改变后方视野。'),
  sideGlass:item('车门升降玻璃','车窗电机经升降器带动玻璃沿导槽移动。侧窗下降时，藏入门内的部分由内外板挡住。'),
  fixedGlass:item('后门固定小窗','分隔条把后门的小块固定玻璃和升降玻璃隔开。升降时小窗留在门框内。'),
  roofPanel:item('全景天窗活动前片','前片后缘先起翘，再沿导轨向后移动到固定玻璃上方。模型只表达运动关系，不代表实车开度。'),
  roofTrack:item('天窗滑轨与举升臂','两侧导轨约束滑块，举升臂把部分前后行程转化为抬升。连杆和导向轨迹为示意。'),
  roofGlass:item('全景天窗固定后片','后片提供采光，不随前片滑动；打开天窗时，前片会移至它的上方。'),
  roofBars:item('车顶纵向行李架','为匹配的横向支架提供连接位置；装载方式与限重以对应车辆手册为准。'),
  flap:item('加油口盖','车身右后侧的外盖，保护内部加注口；真正密封油气的是内部油箱盖。'),
  doorRelease:item('车门内开手柄','拉动手柄，经拉索操纵锁体的释放机构。门锁的锁止状态也会影响能否打开。'),
  doorSwitch:item('电动车窗开关','开关向门控单元发出升降指令，电机通过升降器带动玻璃沿导槽移动。'),
  doorAudio:item('车门扬声器与网罩','音圈带动振膜振动，前面的网罩让声音通过并隔开外物。'),
  undertray:item('发动机下护板','安装在动力总成下方，减少泥水飞溅，并帮助平整车底气流。它不同于盛放机油的油底壳。'),
  dashboard:item('仪表台','支承仪表、屏幕和通风口，内部布置风道与线束。'),
  cluster:item('组合仪表','将传感器和控制单元的信号转成车速、发动机转速和警告提示。'),
  display:item('中央显示屏','显示车辆设定和信息娱乐内容。它接收通信数据，本身不是车载总线。'),
  console:item('中央通道与控制面板','将旋钮、按键与扶手布置在两张前座之间。旋钮和按键把操作转换为电信号。'),
  driver:frontSeat('驾驶席'),frontPassenger:frontSeat('副驾驶席'),
  seatBackL:backSeat('后排左座'),seatBackM:backSeat('后排中座'),seatBackR:backSeat('后排右座'),
  carpet:item('乘员舱地板与中通道','地板承接座椅安装点，中央隆起处给变速箱和纵向传动轴留出空间。'),
  cargo:item('行李厢地板与内衬','地板承托行李，左右轮罩给悬架和车轮留出空间，系固环可配合固定带使用。'),
  cover:item('发动机上装饰罩','遮护缸盖上方的线束和点火线圈，并帮助隔声。它不是密封配气机构的气门室盖。'),
  oilCap:item('机油加注口盖','密封机油加注通道。上方的油壶标识可与储液罐和蓝色清洗液盖区分。'),
  bell:item('变速箱钟形壳','固定在发动机与变速箱的接合处，容纳旋转的变矩器。四驱传动演示中暂时移开它。'),
  gearcase:item('9G-TRONIC 变速箱壳体','包容齿轮组和换挡元件，保持轴系定位。选择行星齿轮演示可看单排运动。'),
  sumpAT:item('变速箱油底壳','收集回流的自动变速箱油；液压控制单元装在它的上方。'),
  guideRoller:item('附件带导向轮','固定轴心改变带路和相邻带轮的包角，光滑轮面与带背接触。张紧轮则另有带预紧的支臂。'),
  chainCover:item('正时机构前盖','封闭发动机前端的链传动区域，内部正时链保持曲轴与凸轮轴的相位关系。'),
  hubCap:item('轮心盖','扣在轮辋中心孔上，遮挡轮端中心并起装饰作用；车轮由周围的螺栓紧固。'),
};
for(let i=0;i<5;i++)features['bolt'+i]=item('车轮螺栓 '+(i+1),'螺栓预紧力把轮辋安装面压在轮端法兰上。编号只用于在模型中辨认位置。');
export const featureOf=o=>features[o?.userData?.feature];
