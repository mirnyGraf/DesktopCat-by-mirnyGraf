import QtQuick
Item {
    id: root
    property var c: bridge.clip
    property int frameIndex: 0
    property var f: c.frames ? c.frames[Math.min(frameIndex,c.frames.length-1)] : [0,0,0,0,false]
    property int labelSlot: 0
    Connections {
        target: bridge
        function onClipChanged() { clock.stop(); root.c=bridge.clip; root.frameIndex=0; if(root.c.frames && root.c.frames.length>1) clock.start() }
        function onKeyChanged() {
            var item=labels.itemAt(root.labelSlot); if(item) item.pop(bridge.key.label)
            root.labelSlot=(root.labelSlot+1)%8
            highlight.visible=true; highlightTimer.restart()
        }
        function onCleared() { highlightTimer.stop(); buttonTimer.stop(); highlight.visible=false; buttons.visible=false; for(var i=0;i<8;i++){var item=labels.itemAt(i);if(item)item.pop('')} }
        function onButtonChanged() { buttons.visible=true; buttonTimer.restart() }
    }
    Timer { id: clock; interval: root.c.interval || 42; repeat:true; onTriggered: { if(root.frameIndex+1<root.c.frames.length) root.frameIndex++; else {stop();bridge.done()} } }
    Item {
        width:360; height:320; scale:root.width/360; transformOrigin:Item.TopLeft
        Image { x:75;y:251;width:250;height:54;source:'clips/keyboard.png' }
        Image { x:43;y:251;width:45;height:50;source:'clips/mouse.png' }
        Item {
            id:highlight;visible:false
            Repeater { model:bridge.key.rects || []; delegate:Rectangle { required property var modelData; x:modelData[0];y:modelData[1];width:modelData[2];height:5.6;radius:.8;color:'#80e7b749' } }
        }
        Timer { id:highlightTimer; interval:200; onTriggered:highlight.visible=false }
        Item { id:buttons; visible:false
            Rectangle { x:bridge.button==='L'?66:48;y:275;width:16;height:19;radius:5;color:'#e5b64a';visible:bridge.button==='L'||bridge.button==='R' }
            Rectangle { x:63;y:277;width:5;height:12;radius:2;color:'#e5b64a';visible:bridge.button==='M'||bridge.button==='W' }
        }
        Timer { id:buttonTimer; interval:230; onTriggered:buttons.visible=false }
        Item { x:25;y:25;width:280;height:280;clip:true
            Image { source:root.c.url || '';cache:true;asynchronous:false;x:-root.f[0];y:-root.f[1];smooth:true }
        }
        Repeater { model:[147,198]; delegate:Image { required property int modelData; x:modelData+root.f[2]+bridge.gaze[0];y:90+root.f[3]+bridge.gaze[1];width:12;height:23;source:'clips/pupil.png';visible:!root.f[4] } }
        Image { x:166+root.f[2];y:131+root.f[3];width:26;height:10;source:'clips/smile.png';visible:root.c.name==='pet' }
        Text { x:242;y:70;text:'♥';font.pixelSize:16;color:'#e8a4b8';visible:root.c.name==='pet' }
        Repeater { id:labels;model:8;delegate:Rectangle {
            id:bubble; required property int index; width:24;height:22;radius:4;color:'#f3f4ed';x:91+index*25;y:245;opacity:0
            function pop(s) { fade.stop();txt.text=s; y=245;opacity=s?1:0;if(s)fade.start() }
            Text { id:txt;anchors.centerIn:parent;font.pixelSize:11;font.bold:true;color:'#222' }
            ParallelAnimation { id:fade;NumberAnimation { target:bubble;property:'y';from:245;to:143;duration:1200 } NumberAnimation { target:bubble;property:'opacity';from:1;to:0;duration:1200 } }
        } }
    }
}
