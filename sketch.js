let gameState = "START"; // START, READY, PLAYING, WON, FAILED
let upperPoints = [];
let lowerPoints = [];
let startRect = { x: 0, y: 0, w: 60, h: 60 };
let endRect = { x: 0, y: 0, w: 60, h: 60 };
let trail = [];
const TRAIL_LENGTH = 30; // 軌跡的長度

function setup() {
  createCanvas(windowWidth, windowHeight);
  generatePath();
}

function draw() {
  background(240);

  if (gameState === "START") {
    showStartScreen();
  } else if (gameState === "READY") {
    readyGame();
  } else if (gameState === "PLAYING") {
    playGame();
  } else if (gameState === "WON") {
    showEndScreen("恭喜成功！", color(0, 150, 0));
  } else if (gameState === "FAILED") {
    showEndScreen("失敗了！請重新開始", color(200, 0, 0));
  }
}

// 產生隨機路徑
function generatePath() {
  upperPoints = [];
  lowerPoints = [];
  
  let step = 10; // 縮小取樣間距，讓軌道變得圓滑
  let phaseOffset = random(TWO_PI); // 隨機相位，讓每次波浪的起伏起點不同
  let ampOffset = random(1000); // 隨機幅度雜訊種子

  for (let x = 0; x <= width + step; x += step) {
    let t = x / width; // 0 到 1 的進度比例，代表離終點的距離
    
    // 1. 軌道轉折幅度隨機：利用柏林雜訊 (Perlin Noise) 讓波浪起伏隨機且平滑地變化
    let amplitude = map(noise(ampOffset + x * 0.005), 0, 1, 10, height * 0.25); 
    
    // 2. 軌道寬度固定為 100，取消變窄設定
    let gap = 100; 
    
    // 3. 規律波浪軌道：僅使用正弦波 (Sine)
    let waveFreq = map(t, 0, 1, 0.01, 0.03); // 主波浪頻率
    let baseY = height / 2 + sin(phaseOffset + x * waveFreq) * amplitude;
    
    upperPoints.push({ x: x, y: baseY - gap / 2 });
    lowerPoints.push({ x: x, y: baseY + gap / 2 });
  }

  // 設定起點與終點區域
  startRect.x = 0;
  startRect.y = upperPoints[0].y - 15;
  startRect.w = 60;
  startRect.h = lowerPoints[0].y - upperPoints[0].y + 30;

  endRect.w = 60;
  endRect.x = width - endRect.w;
  
  // 找到對應終點 X 座標的軌道索引
  let endIndex = Math.floor(endRect.x / step);
  if (endIndex >= upperPoints.length) endIndex = upperPoints.length - 1;
  
  endRect.y = upperPoints[endIndex].y - 15;
  endRect.h = lowerPoints[endIndex].y - upperPoints[endIndex].y + 30;
}

function showStartScreen() {
  fill(0);
  textAlign(CENTER);
  textSize(24);
  text("電流急急棒", width / 2, height / 2 - 40);
  
  // 開始按鈕
  fill(100, 200, 100);
  rect(width / 2 - 50, height / 2, 100, 40, 5);
  fill(255);
  textSize(18);
  text("開始遊戲", width / 2, height / 2 + 25);
}

function readyGame() {
  drawPath();
  trail = []; // 每次準備時都清空軌跡

  fill(0);
  textSize(20);
  textAlign(CENTER);
  text("請將滑鼠移至左側綠色起點開始", width / 2, 40);

  // 檢查滑鼠是否進入起點區域
  if (mouseX >= startRect.x && mouseX <= startRect.x + startRect.w &&
      mouseY >= startRect.y && mouseY <= startRect.y + startRect.h) {
    gameState = "PLAYING";
  }
}

function playGame() {
  drawPath();

  // 將滑鼠目前位置加入軌跡陣列
  trail.push(createVector(mouseX, mouseY));
  if (trail.length > TRAIL_LENGTH) {
    trail.shift(); // 如果軌跡太長，就移除最舊的點
  }

  // 檢查是否碰到牆壁 (利用 get() 檢查顏色或座標判斷)
  // 簡化判斷：如果滑鼠位置在路徑之外
  if (isHittingWall(mouseX, mouseY)) {
    gameState = "FAILED";
  }

  // 檢查是否到達終點
  if (mouseX > endRect.x && mouseY > endRect.y && mouseY < endRect.y + endRect.h) {
    gameState = "WON";
  }

  // 畫出提示
  fill(0);
  textSize(14);
  textAlign(LEFT);
  text("保持滑鼠在路徑內！", 10, 20);
}

function drawPath() {
  noFill();
  stroke(50);
  strokeWeight(3);

  // 繪製上方線條
  beginShape();
  for (let p of upperPoints) {
    vertex(p.x, p.y);
  }
  endShape();

  // 繪製下方線條
  beginShape();
  for (let p of lowerPoints) {
    vertex(p.x, p.y);
  }
  endShape();

  // 繪製電流特效
  drawElectricity(upperPoints);
  drawElectricity(lowerPoints);

  // 繪製起點與終點標示
  noStroke();
  fill(0, 200, 0, 100);
  rect(0, startRect.y, startRect.w, startRect.h); // 起點
  fill(200, 0, 0, 100);
  rect(endRect.x, endRect.y, endRect.w, endRect.h); // 終點

  // 繪製滑鼠軌跡
  for (let i = 0; i < trail.length; i++) {
    let p = trail[i];
    // 越舊的點越透明、越小
    let alpha = map(i, 0, trail.length, 0, 200);
    let size = map(i, 0, trail.length, 0, 8);
    fill(255, 0, 0, alpha);
    noStroke();
    ellipse(p.x, p.y, size, size);
  }

  // 繪製滑鼠當前位置的紅點
  fill(255, 0, 0);
  noStroke();
  ellipse(mouseX, mouseY, 8, 8);
}

function isHittingWall(mx, my) {
  // 允許在起點與終點區域內安全移動（避免因矩形超出邊界而誤判觸電）
  if (mx >= startRect.x && mx <= startRect.x + startRect.w &&
      my >= startRect.y && my <= startRect.y + startRect.h) {
    return false;
  }
  if (mx >= endRect.x && mx <= endRect.x + endRect.w &&
      my >= endRect.y && my <= endRect.y + endRect.h) {
    return false;
  }

  // 基本邏輯：判斷滑鼠 X 座標對應的上下邊界
  for (let i = 0; i < upperPoints.length - 1; i++) {
    if (mx >= upperPoints[i].x && mx <= upperPoints[i+1].x) {
      // 使用線性插值找到當前 X 座標對應的 Y 邊界
      let amt = (mx - upperPoints[i].x) / (upperPoints[i+1].x - upperPoints[i].x);
      let upperY = lerp(upperPoints[i].y, upperPoints[i+1].y, amt);
      let lowerY = lerp(lowerPoints[i].y, lowerPoints[i+1].y, amt);
      
      if (my <= upperY || my >= lowerY) {
        return true;
      }
    }
  }
  // 移出畫布也算失敗
  if (mx < 0 || mx > width || my < 0 || my > height) return true;
  return false;
}

function showEndScreen(msg, bgColor) {
  fill(bgColor);
  rect(0, 0, width, height);
  fill(255);
  textAlign(CENTER);
  textSize(32);
  text(msg, width / 2, height / 2);
  textSize(16);
  text("點擊滑鼠重新開始", width / 2, height / 2 + 40);
}

function mousePressed() {
  if (gameState === "START") {
    // 檢查是否點擊開始按鈕
    if (mouseX > width / 2 - 50 && mouseX < width / 2 + 50 &&
        mouseY > height / 2 && mouseY < height / 2 + 40) {
      // 請求進入全螢幕模式
      if (!fullscreen()) {
        fullscreen(true);
      }
      gameState = "READY";
      // 進入準備狀態，等待玩家將滑鼠移入起點
    }
  } else if (gameState === "WON" || gameState === "FAILED") {
    generatePath();
    gameState = "START";
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  generatePath(); // 確保進入全螢幕或視窗縮放後，路徑能重新適應新畫面大小
}

/**
 * 繪製軌道的電流特效
 * @param {object[]} path 點的陣列 (upperPoints 或 lowerPoints)
 */
function drawElectricity(path) {
  stroke(0, 150, 255, 150);
  strokeWeight(1.5);
  noFill();
  beginShape();

  if (path.length === 0) {
    endShape();
    return;
  }

  vertex(path[0].x, path[0].y);

  // 因為軌道點已經很密集(每10px一點)，直接在每個點加上法向偏移即可
  for (let i = 1; i < path.length - 1; i++) {
    let pPrev = path[i - 1];
    let p = path[i];
    let pNext = path[i + 1];

    let angle = atan2(pNext.y - pPrev.y, pNext.x - pPrev.x);
    let offsetAngle = angle + HALF_PI;
    let offset = random(-3.5, 3.5);

    let jitterX = p.x + cos(offsetAngle) * offset;
    let jitterY = p.y + sin(offsetAngle) * offset;
    vertex(jitterX, jitterY);
  }
  vertex(path[path.length - 1].x, path[path.length - 1].y);
  endShape();
}