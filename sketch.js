// "LIFT EVERY VOICE" BY BROCK ADAMS 
/* Inspired by my personal upbringing amidst the African diaspora, my project, Lift Every Voice, explores how the personal narrative of individuals contribute to a collective tapestry of shared culture and experience. The project consists of a digital interface that mimics the practice of Kuba textile weaving, which comes from the Democratic Republic of Congo, which is where my people come from. I have grown up not knowing much about my ancestral homeland, though the shared experiences of others who have also been severed from their places of origin across the diaspora have given me strength and community.

This project encourages participants to also share their stories and to contribute to a great narrative collective that has persisted despite systems of colonial oppression and class hierarchy attempting to strip those of their voices. From a physical perspective, users press a button and speak into a microphone. They then have ten seconds to share where they're from and provide context to their own story. The project then translates their audio input into a series of designs inspired by Kuba weaving, with colors corresponding to the frequency of their voice over the ten-second period. The colors of red, green, and black, also correlate to the flag of the Pan-African movement, which seeks to unify all Black voices across the diaspora. If the voices have been left idle for a minute and forty-four seconds, which mirrors the year of 1440, when the Trans Atlantic slave trade started, the tapestry is dissolved and wiped clean, attempting to silence the voices that have come before. However, the cycle begins again with new voices being added to the collective of those who came before.*/

//establishing variables
let cnv;
let mic, fft, amp;
let backgroundImage;

const COLUMNS = 10;
const ROWS = 7;
let tileSize;

let grid = [];
let currentRow =0;

let isRecording = false;
let recordingStartTime = 0;
const SLICEDURATION = 1000;
let activeCol = 0;
let currentSliceSamples = [];
//setting value for fade-in animation
const FADEINDURATION = 650;
//time for fade-out animation
const FADEOUTDURATION = 1200;
//time before screen is reset after sitting idle
const AUTORESETDELAY = 104000;

let lastActiveTime = 0;
let isFadingOut = false;
let fadeOutStartTime = 0;
//setting array for patterns, large and small
let imgsSmall = {
  red: [], 
  black: [], 
  green:[]
};
let imgsBig = {
  red: [], 
  black: [], 
  green:[]
};

async function setup(){
  cnv = createCanvas(1000,700);
  tileSize = width/COLUMNS;
  //background tapesry image
  backgroundImage = await loadImage("assets/fabricnew.jpg");
  //set up arrays with image files
  imgsSmall.red = [
    await loadImage ("assets/redtile1.png"),
    await loadImage ("assets/redtile2.png"),
    await loadImage ("assets/redtile3.png")
  ]
  imgsSmall.black = [
    await loadImage ("assets/blacktile1.png"),
    await loadImage ("assets/blacktile2.png"),
    await loadImage ("assets/blacktile3.png")
  ]
  imgsSmall.green = [
    await loadImage ("assets/greentile1.png"),
    await loadImage ("assets/greentile2.png"),
    await loadImage ("assets/greentile3.png")
  ]
  imgsBig.red = [
    await loadImage ("assets/bigredtile1.png"),
    await loadImage ("assets/bigredtile2.png"),
    await loadImage ("assets/bigredtile3final.png")
  ]
  imgsBig.black = [
    await loadImage ("assets/bigblacktile1.png"),
    await loadImage ("assets/bigblacktile2.png"),
    await loadImage ("assets/bigblacktile3.png")
  ]
  imgsBig.green = [
    await loadImage ("assets/biggreentile1.png"),
    await loadImage ("assets/biggreentile2.png"),
    await loadImage ("assets/biggreentile3.png")
  ]
//empty grid is established
  resetGrid();
//set up microphone functionality
  mic = new p5.AudioIn();
  amp = new p5.Amplitude();
  fft = new p5.FFT();
 mic.connect(amp);
 mic.connect (fft);
}
//setup for grid
function resetGrid(){
  grid = Array.from({length: ROWS}, () => Array(COLUMNS).fill(null));
  currentRow = 0;
  isFadingOut = false;
}
//resizing window for display
function windowResized(){
  cnv.center;
}
//on button press --> trigger
//row that the user is currently on triggers live "printing"
function keyPressed(){
  if(keyCode === 13 && !isRecording){
    if (currentRow >= ROWS || isFadingOut) {
      resetGrid();
    }
    userStartAudio();
    mic.start();
    isRecording = true;
    recordingStartTime = millis();
    lastActiveTime = millis();
    activeCol = 0;
    currentSliceSamples = [];
  }
  //pressing R key while not recording manually resets screen
  if((keyCode === 82) && !isRecording && !isFadingOut){
    if (hasAnyTiles()){
      isFadingOut = true;
      fadeOutStartTime = millis();
    }
  }
  }
//dissolve doesn't run if tapestry is empty
function hasAnyTiles(){
 return currentRow > 0 || grid[0].some(cell => cell !== null);
}

function draw(){
  image(backgroundImage, 0,0,width,height)
  //code for recording and populating tapestry with images
  if (isRecording){
    let elapsed = millis() - recordingStartTime;
    //pauses dissolve if recording is actively happening
    lastActiveTime = millis();

    let vol = amp.getLevel();
    let waveform = fft.waveform();
    let freq = detectPitch(waveform, getAudioContext().sampleRate);
    currentSliceSamples.push({vol, freq});

    let targetCol = Math.floor(elapsed/SLICEDURATION);
    if (targetCol > activeCol && activeCol < COLUMNS){
      processColumn(activeCol, currentSliceSamples);
      currentSliceSamples = [];
      activeCol = targetCol;
    }
    if(activeCol >= COLUMNS){
      mic.stop();
      isRecording = false;
      //1 minute 44 second timer begins
      lastActiveTime = millis()
      advanceToNextRow();
    }
  }
  //check for timer and make sure it doesn't trigger while recording sound
  if(!isRecording && !isFadingOut && hasAnyTiles()){
    if (millis()-lastActiveTime >= AUTORESETDELAY){
      isFadingOut = true;
      fadeOutStartTime = millis();
    }
  }

  //fadeout animation and tapestry reset
  if (isFadingOut){
    if(millis()-fadeOutStartTime >= FADEOUTDURATION){
      resetGrid();
    }
  }
//blend patterns on top of tapestry
  blendMode(MULTIPLY);
  drawGrid();
  blendMode(BLEND);
  
}
function processColumn(colIndex, samples){
  let maxVol = 0;
  let validFreqs = [];

  for (let s of samples) {
    if(s.vol > maxVol) maxVol = s.vol;
    if(s.freq > 60 && s.freq < 1500) validFreqs.push(s.freq);
  }

  let avgFreq = validFreqs.length > 0
  ? validFreqs.reduce((a,b) => a + b,0)/ validFreqs.length
    : 130;

  let tileData = {
    col: colIndex,
    color: getColorFromPitch(avgFreq),
    isLarge: maxVol > 0.09
  };
  placeTileInGrid(tileData)
}

function placeTileInGrid(tileData){
  let r = currentRow;
  let c = tileData.col;

  if (grid[r][c] !== null) return;
//determines placement for large image tiles
  let canFitLarge=
    tileData.isLarge &&
    c + 1 <COLUMNS &&
    r + 1 <ROWS  &&
    grid[r][c+1] === null &&
    grid[r+1][c] === null &&
    grid[r+1][c+1] === null;

  if(canFitLarge){
    grid[r][c] ={
      img: random(imgsBig[tileData.color]),
      span: 2,
      spawnTime: millis()
    };
    grid[r][c+1] = "OCCUPIED";
    grid[r+1][c] = "OCCUPIED";
    grid[r+1][c+1] = "OCCUPIED";
  } else {
    grid[r][c] = {
      img: random(imgsSmall[tileData.color]),
      span: 1,
      spawnTime: millis()
    };
  }
}
  function advanceToNextRow(){
    currentRow++;
    while (currentRow < ROWS && grid[currentRow].every(cell => cell!== null)){
      currentRow++;
    }
  }
//image gird fade-in/fade-out effects
function drawGrid(){
  push();
  imageMode(CENTER);

  let fadeOutMultiplier = 1.0;
  if (isFadingOut){
    let fadeProgress = constrain((millis() - fadeOutStartTime)/FADEOUTDURATION, 0, 1);
    fadeOutMultiplier = 1.0 - fadeProgress;
  }
//skip any occupied image tiles
  for (let r = 0; r < ROWS; r++){
    for (let c = 0; c < COLUMNS; c++){
      let cell = grid[r][c];
      if (cell && cell !== "OCCUPIED"){
        let age = millis() - cell.spawnTime;
        let progress = constrain(age/FADEINDURATION, 0,1);
        let eased = 1 - pow(1 - progress, 3);

        let alphaTile = eased * 255 * fadeOutMultiplier;
        let fullSize = tileSize * cell.span;
        //finds exact center of each image in tile
        let centerX = c * tileSize + fullSize /2;
        let centerY = r * tileSize + fullSize /2;

        tint(255, alphaTile);
        image(cell.img, centerX, centerY, fullSize, fullSize);
      }
    }
  }

  noTint();
  pop();
}
  //coloring each image based on pitch
  function getColorFromPitch(freq){
    //midi formula takes audio input and assigns it to midi note which then assigns to color
    let midi = Math.round(12*(Math.log(freq/440)/Math.log(2))+69);
    //maps note based on 12 index octave
    let noteIndex = ((midi % 12)+12)%12;

    if (noteIndex <=3) return "black"; // notes C-D#
    if (noteIndex <=7) return "red"; // notes E-G
    return "green"; // notes G#-B
  }
  //detect pitch via autocorrelation
  //pitch is measured against other recorded samples
  function detectPitch(buffer,sampleRate){
    let size = buffer.length;
    //is room silent
    let rms = 0;
    for (let i=0; i < size; i++) rms += buffer[i]*buffer[i];
    rms = Math.sqrt(rms/size);
    //accounts for low background noise
    if (rms<0.01) return -1;
    let r1 = 0, r2 = size -1, threshold = 0.2;
    for(let i =0; i < size /2; i++){
      if (Math.abs(buffer[i])<threshold){
        r1 = i; 
        break;
      }
    }
      for(let i =1; i< size/2; i++){
        if (Math.abs(buffer[size - i])<threshold){
          r2 = size - i; 
          break;
        }
      }
        let trimmed = buffer.slice(r1,r2);
        let trimmedSize = trimmed.length;
        let correlations = new Array(trimmedSize).fill(0);

        for(let lag = 0; lag <trimmedSize; lag++){
          for(let i =0; i < trimmedSize - lag; i++){
            correlations[lag] += trimmed [i] * trimmed[i + lag];
          }
        }
        let dip = 0;
        while(dip < trimmedSize -1 && correlations[dip] > correlations[dip +1]) dip++;

        let maxVal = -1, maxPos = -1;
        for (let i = dip; i< trimmedSize; i++){
          if(correlations[i] > maxVal){
            maxVal = correlations[i];
            maxPos = i;
          }
        }
        return maxPos >0? sampleRate/maxPos : -1;

  }


