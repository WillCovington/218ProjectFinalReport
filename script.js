/* CUCUMBER CUTTING FRENZY — SITE INTERACTIONS
   The website is intentionally self-contained and framework-free.
   To replace a media placeholder, save a photo/diagram at its filename in index.html.
*/
(() => {
  'use strict';

  // ----------------------------------------------------
  // PLAYABLE GAME DEMO (browser-only recreation)
  // ----------------------------------------------------
  const gameDemo = document.getElementById('gameDemo');
  const gameBoard = document.getElementById('gameBoard');
  const knifeHandle = document.getElementById('knifeHandle');
  const knifeRig = document.getElementById('knifeRig');
  const gameKnob = document.getElementById('difficultyKnob');
  const gameTime = document.getElementById('gameTime');
  const gameStatus = document.getElementById('gameStatus');
  const gameCountdown = document.getElementById('gameCountdown');
  const countdownNumber = document.getElementById('countdownNumber');
  const gamePhaseLabel = document.getElementById('gamePhaseLabel');
  const gameScore = document.getElementById('gameScore');
  const gameLevel = document.getElementById('gameLevel');
  const gameCutGoal = document.getElementById('gameCutGoal');
  const gameCuts = document.getElementById('gameCuts');
  const gameLeds = document.getElementById('gameLeds');
  const cutSplash = document.getElementById('cutSplash');
  const gameReset = document.getElementById('gameReset');
  if (gameDemo && gameBoard && knifeHandle && gameKnob) {
    let level = 3;
    let phase = 'ready';             // ready / countdown / playing / grace / ended
    let position = .12;             // 0 = knife raised; 1 = knife down
    let held = false;
    let raisedSinceLastCut = false;
    let pointerId = null;
    let knobPointerId = null;
    let downY = 0;
    let startPosition = position;
    let chops = 0;
    let cucumbers = 0;
    let countdownStart = 0;
    let playStart = 0;
    let releaseStart = 0;
    let animationFrame = null;

    function setMessage(message) { gameStatus.textContent = message; }
    function renderKnife() {
      knifeRig.style.setProperty('--knife-shift', `${Math.round(position * Math.min(93, gameBoard.clientHeight * .22))}px`);
    }
    function renderLeds() {
      const target = level * 5;
      const lit = phase === 'ready' || phase === 'countdown'
        ? level
        : Math.max(0, Math.ceil((target - chops) / target * 6));
      [...gameLeds.children].forEach((led, i) => led.classList.toggle('is-on', i < lit));
      gameLeds.setAttribute('aria-label', `${lit} of 6 LED indicators illuminated`);
    }
    function renderScore() {
      gameCuts.textContent = String(chops);
      gameCutGoal.textContent = String(level * 5);
      gameScore.textContent = String(cucumbers).padStart(2, '0');
      renderLeds();
    }
    function setPhase(next) {
      phase = next;
      const labels = {ready:'READY', countdown:'COUNTDOWN', playing:'CHOPPING', grace:'RE-GRAB!', ended:'GAME OVER'};
      gamePhaseLabel.textContent = labels[phase];
      gameDemo.classList.toggle('is-playing', phase === 'playing');
      gameDemo.classList.toggle('is-over', phase === 'ended');
      gameKnob.setAttribute('aria-disabled', String(phase !== 'ready'));
      renderLeds();
    }
    function setLevel(next) {
      if (phase !== 'ready') return;
      level = Math.min(5, Math.max(1, Math.round(next)));
      gameLevel.textContent = String(level).padStart(2, '0');
      gameKnob.style.setProperty('--knob-angle', `${-120 + (level - 1) * 60}deg`);
      gameKnob.setAttribute('aria-valuenow', String(level));
      gameKnob.setAttribute('aria-valuetext', `Level ${level}, ${level * 5} chops per cucumber`);
      renderScore();
      setMessage(`Level ${level} selected · ${level * 5} cuts per cucumber. Hold the knife to begin.`);
    }
    function showCountdown(value, subtitle) {
      gameCountdown.hidden = false;
      countdownNumber.textContent = value;
      gameCountdown.querySelector('small').textContent = subtitle;
    }
    function hideCountdown() { gameCountdown.hidden = true; }
    function scheduleTick() {
      if (animationFrame !== null) return;
      animationFrame = requestAnimationFrame(tick);
    }
    function tick(now) {
      animationFrame = null;
      if (phase === 'countdown') {
        const remaining = Math.ceil((3000 - (now - countdownStart)) / 1000);
        if (remaining > 0) {
          showCountdown(String(remaining), 'GET READY');
        } else {
          setPhase('playing');
          playStart = now;
          raisedSinceLastCut = held && position < .3;
          hideCountdown();
          gameTime.textContent = '60';
          setMessage('GO! Raise the knife, then drag down to chop. Keep holding!');
        }
      }
      if (phase === 'playing' || phase === 'grace') {
        const remaining = Math.max(0, 60 - (now - playStart) / 1000);
        gameTime.textContent = String(Math.ceil(remaining)).padStart(2, '0');
        if (remaining <= 0) {
          finishRound(false);
        } else if (phase === 'grace') {
          const seconds = Math.ceil((3000 - (now - releaseStart)) / 1000);
          if (seconds <= 0) finishRound(true);
          else showCountdown(String(seconds), 'RE-GRAB!');
        }
      }
      if (phase === 'countdown' || phase === 'playing' || phase === 'grace') scheduleTick();
    }
    function beginCountdown() {
      setPhase('countdown');
      countdownStart = performance.now();
      showCountdown('3','GET READY');
      setMessage('Hold the handle through the 3-second countdown.');
      scheduleTick();
    }
    function finishRound(aborted) {
      setPhase('ended');
      raisedSinceLastCut = false;
      gameTime.textContent = aborted ? gameTime.textContent : '00';
      showCountdown(aborted ? '×' : 'END', aborted ? 'ROUND CANCELLED' : 'TIME UP');
      setMessage(aborted
        ? 'Handle released too long. Round cancelled — press Reset to play again.'
        : `Time! ${cucumbers} cucumber${cucumbers === 1 ? '' : 's'} completed · ${cucumbers} treat${cucumbers === 1 ? '' : 's'} earned. Press Reset to replay.`);
    }
    function triggerCut() {
      chops += 1;
      cutSplash.classList.remove('burst');
      void cutSplash.offsetWidth; // restart CSS effect
      cutSplash.classList.add('burst');
      if (chops >= level * 5) {
        cucumbers += 1;
        chops = 0;
        setMessage(`Cucumber complete! ${cucumbers} treat${cucumbers === 1 ? '' : 's'} earned. Keep chopping!`);
      } else {
        setMessage(`Good chop! ${chops} of ${level * 5} cuts · lift the knife for the next one.`);
      }
      renderScore();
    }
    function moveKnife(next) {
      position = Math.min(1, Math.max(0, next));
      renderKnife();
      if (phase !== 'playing' || !held) return;
      if (position <= .27) raisedSinceLastCut = true;
      if (position >= .74 && raisedSinceLastCut) {
        raisedSinceLastCut = false;
        triggerCut();
      }
    }
    function grabKnife() {
      if (held || phase === 'ended') return;
      held = true;
      knifeHandle.classList.add('is-grabbing');
      if (phase === 'ready') beginCountdown();
      else if (phase === 'grace') {
        setPhase('playing');
        hideCountdown();
        raisedSinceLastCut = position <= .27;
        setMessage('Nice save! Raise the knife, then chop.');
      }
    }
    function releaseKnife() {
      if (!held) return;
      held = false;
      knifeHandle.classList.remove('is-grabbing');
      raisedSinceLastCut = false;
      if (phase === 'countdown') {
        setPhase('ready');
        hideCountdown();
        setMessage('Countdown cancelled. Hold the knife again to restart.');
      } else if (phase === 'playing') {
        setPhase('grace');
        releaseStart = performance.now();
        showCountdown('3','RE-GRAB!');
        setMessage('Knife released! Re-grab the handle within 3 seconds.');
      }
    }
    knifeHandle.addEventListener('pointerdown', e => {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      pointerId = e.pointerId;
      downY = e.clientY;
      startPosition = position;
      try { knifeHandle.setPointerCapture(pointerId); } catch (_) {}
      grabKnife();
    });
    knifeHandle.addEventListener('pointermove', e => {
      if (!held || pointerId !== e.pointerId) return;
      const distance = Math.max(60, Math.min(93, gameBoard.clientHeight * .22));
      moveKnife(startPosition + (e.clientY - downY) / distance);
    });
    knifeHandle.addEventListener('pointerup', e => {
      if (e.pointerId === pointerId) { pointerId = null; releaseKnife(); }
    });
    knifeHandle.addEventListener('pointercancel', e => {
      if (e.pointerId === pointerId) { pointerId = null; releaseKnife(); }
    });
    knifeHandle.addEventListener('lostpointercapture', () => {
      if (pointerId !== null) { pointerId = null; releaseKnife(); }
    });
    // Keyboard: hold Space on the knife; use Up and Down to move it.
    knifeHandle.addEventListener('keydown', e => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (!e.repeat) grabKnife();
      } else if (held && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault();
        moveKnife(position + (e.key === 'ArrowDown' ? .31 : -.31));
      }
    });
    knifeHandle.addEventListener('keyup', e => {
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); releaseKnife(); }
    });
    window.addEventListener('blur', releaseKnife);
    function updateKnobFromPointer(e) {
      const rect = gameKnob.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      // Ignore near-center presses; they do not specify a reliable angle.
      if (Math.hypot(dx, dy) < rect.width * .17) return;
      let angle = Math.atan2(dy, dx) * 180 / Math.PI + 90;
      if (angle > 180) angle -= 360;
      const snapped = Math.round((Math.min(120,Math.max(-120,angle)) + 120) / 60) + 1;
      setLevel(snapped);
    }
    gameKnob.addEventListener('pointerdown', e => {
      if (phase !== 'ready' || (e.button !== undefined && e.button !== 0)) return;
      e.preventDefault();
      knobPointerId = e.pointerId;
      try {gameKnob.setPointerCapture(knobPointerId);} catch (_) {}
      updateKnobFromPointer(e);
    });
    gameKnob.addEventListener('pointermove', e => {
      if (e.pointerId === knobPointerId) updateKnobFromPointer(e);
    });
    gameKnob.addEventListener('pointerup', e => {
      if (e.pointerId === knobPointerId) knobPointerId = null;
    });
    gameKnob.addEventListener('pointercancel', e => {
      if (e.pointerId === knobPointerId) knobPointerId = null;
    });
    gameKnob.addEventListener('keydown', e => {
      if (phase !== 'ready') return;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {e.preventDefault();setLevel(level+1);}
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {e.preventDefault();setLevel(level-1);}
      else if (e.key === 'Home') {e.preventDefault();setLevel(1);}
      else if (e.key === 'End') {e.preventDefault();setLevel(5);}
    });
    gameReset.addEventListener('click', () => {
      held = false;
      pointerId = null;
      knifeHandle.classList.remove('is-grabbing');
      if (animationFrame !== null) cancelAnimationFrame(animationFrame);
      animationFrame = null;
      setPhase('ready');
      position = .12;
      raisedSinceLastCut = false;
      chops = 0;
      cucumbers = 0;
      hideCountdown();
      gameTime.textContent = '60';
      renderKnife();
      setLevel(level);
    });
    renderKnife();
    setLevel(3);
  }

  // Media slots automatically change from their editable instructions
  // to a real image as soon as a file exists at the specified path.
  document.querySelectorAll('[data-media-slot]').forEach(slot => {
    const img = slot.querySelector('img');
    if (!img) return;
    const showImage = () => slot.classList.toggle('has-image', img.naturalWidth > 0);
    img.addEventListener('load', showImage);
    img.addEventListener('error', () => slot.classList.remove('has-image'));
    if (img.complete) showImage();
  });

  // Mechanical process carousel.
  document.querySelectorAll('.process-carousel').forEach(carousel => {
    const slides = [...carousel.querySelectorAll('[data-process-slide]')];
    const current = carousel.querySelector('[data-process-current]');
    const previous = carousel.querySelector('[data-process-prev]');
    const next = carousel.querySelector('[data-process-next]');
    let index = 0;

    const showSlide = nextIndex => {
      index = (nextIndex + slides.length) % slides.length;
      slides.forEach((slide, slideIndex) => {
        slide.classList.toggle('is-active', slideIndex === index);
        const video = slide.querySelector('video');
        if (video) {
          if (slideIndex === index) video.play().catch(() => {});
          else video.pause();
        }
      });
      if (current) current.textContent = String(index + 1);
    };

    previous?.addEventListener('click', () => showSlide(index - 1));
    next?.addEventListener('click', () => showSlide(index + 1));
    showSlide(0);
  });

  const drawingDialog = document.querySelector('[data-drawing-dialog]');
  if (drawingDialog instanceof HTMLDialogElement) {
    const drawingFrame = drawingDialog.querySelector('[data-drawing-full]');
    const drawingTitle = drawingDialog.querySelector('#drawing-dialog-title');
    const closeDrawing = drawingDialog.querySelector('[data-drawing-close]');

    document.querySelectorAll('[data-drawing-pdf]').forEach(link => {
      link.addEventListener('click', event => {
        event.preventDefault();
        const pdf = link.getAttribute('data-drawing-pdf');
        if (!pdf || !drawingFrame || !drawingTitle) return;
        drawingTitle.textContent = link.getAttribute('data-drawing-title') || 'Mechanical drawing';
        drawingFrame.src = pdf;
        drawingDialog.showModal();
      });
    });

    closeDrawing?.addEventListener('click', () => drawingDialog.close());
    drawingDialog.addEventListener('click', event => {
      if (event.target === drawingDialog) drawingDialog.close();
    });
    drawingDialog.addEventListener('close', () => {
      if (drawingFrame) drawingFrame.removeAttribute('src');
    });
  }

  // Interactive labels for the clean mechanical CAD overview.
  document.querySelectorAll('.cad-media-slot').forEach(slot => {
    const img = slot.querySelector('img');
    const stage = slot.querySelector('.cad-stage');
    if (!img || !stage) return;

    const sizeContainedImage = () => {
      const slotRect = slot.getBoundingClientRect();
      if (!img.naturalWidth || !img.naturalHeight || !slotRect.width || !slotRect.height) return;
      const scale = Math.min(slotRect.width / img.naturalWidth, slotRect.height / img.naturalHeight);
      const width = img.naturalWidth * scale;
      const height = img.naturalHeight * scale;
      stage.style.width = `${width}px`;
      stage.style.height = `${height}px`;
      stage.style.left = `${(slotRect.width - width) / 2}px`;
      stage.style.top = `${(slotRect.height - height) / 2}px`;
    };

    img.addEventListener('load', sizeContainedImage);
    if (img.complete) sizeContainedImage();
    window.addEventListener('resize', sizeContainedImage);

    const hotspots = [...stage.querySelectorAll('.cad-hotspot')];
    const deactivateAll = except => {
      hotspots.forEach(hotspot => {
        if (hotspot !== except) hotspot.classList.remove('is-active');
      });
    };

    hotspots.forEach(hotspot => {
      hotspot.addEventListener('click', event => {
        event.stopPropagation();
        const active = hotspot.classList.toggle('is-active');
        deactivateAll(active ? hotspot : null);
      });
      hotspot.addEventListener('keydown', event => {
        if (event.key === 'Escape') hotspot.classList.remove('is-active');
      });
    });

    document.addEventListener('click', () => deactivateAll(null));
  });

  // Collapsible mobile navigation.
  const menuToggle = document.getElementById('menuToggle');
  const primaryNav = document.getElementById('primaryNav');
  if (menuToggle && primaryNav) {
    menuToggle.addEventListener('click', () => {
      const open = menuToggle.getAttribute('aria-expanded') !== 'true';
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      primaryNav.classList.toggle('is-open', open);
    });
    primaryNav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      primaryNav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Open navigation');
    }));
  }

  // Compact scroll progress indicator.
  const readingProgress = document.getElementById('readingProgress');
  let scheduled = false;
  function updateReadingProgress() {
    const total = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    readingProgress.style.transform = `scaleX(${Math.min(1, window.scrollY / total)})`;
    scheduled = false;
  }
  window.addEventListener('scroll', () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(updateReadingProgress);
  }, {passive:true});
  window.addEventListener('resize', updateReadingProgress);
  updateReadingProgress();

  // Service pseudocode: detailed pseudocode breakdowns of the project services
  // and their supporting hardware driver modules.
  const serviceSelect = document.getElementById('serviceSelect');
  const servicePseudocode = document.getElementById('servicePseudocode');
  const serviceFileName = document.getElementById('serviceFileName');
  const serviceRole = document.getElementById('serviceRole');
  const serviceEvents = document.getElementById('serviceEvents');
  const serviceEventDescriptions = document.getElementById('serviceEventDescriptions');
  const serviceExplanationTitle = document.getElementById('serviceExplanationTitle');
  const serviceExplanation = document.getElementById('serviceExplanation');
  const supportingModulesSection = document.getElementById('supportingModulesSection');
  const supportingModulesSub = document.getElementById('supportingModulesSub');
  const supportingModulesList = document.getElementById('supportingModulesList');

  const serviceGuides = {
    setup: {
      file: 'SetupService.c',
      role: 'Selects difficulty and starts the game only after a completed countdown.',
      events: 'ES_POTENTIOMETER · ES_HANDLE_TOUCH · ES_HANDLE_RELEASE · COUNTDOWN_TIMER',
      title: 'SetupService: how a round begins',
      explanation: 'The service owns setup, difficulty selection, the three-second countdown, and resetting to the initial state.',
      pseudocode: `- Setup Service
  - Potentiometer to Difficulty Level Helper Function
    - ADC value passed in
    - If ADC > 1023 (max for potentiometer)
      - Set ADC = 1023
    - Return ADC times 5 divided by 1024 + 1 (conversion formula to level select)
  - Calculate Difficulty Helper Function
    - Level passed in
    - Check to make sure level is within 1 and 5
    - Return 20 times level (20 chop incremental difficulty)
  - Set Difficulty Helper Function
    - Level passed in
    - Ensure level is within 1 and 5
    - Set cut threshold to CalculateDifficulty(Level)
    - Set LED lit up count in LED Service to Level
  - Enter Selection Mode Helper Function
    - Stop the countdown timer and the play timer
    - Post a not playing event to the play service
    - Send a reset event to the Treat service
    - Enter select mode
    - Move timer arm to the setup position
    - Set difficulty level based on potentiometer reading using helper functions
  - Start Countdown Helper Function
    - Ensure we were in Setup mode
    - Go into countdown mode
    - Post an audio event for 3 2 1 GO
    - Initialize the countdown timer
  - Start Gameplay Helper Function
    - Ensure we were in countdown mode
    - Go into setup game mode
    - Start the play timer
    - Post to play service with the cut threshold as an event parameter
    - Post to the deadman service to indicate we have begun play
  - Init Setup Service
    - Post init event to itself
  - Run Setup Service
    - Case event is init
      - Move treat servo
      - Enter selection mode
    - Case event is start button or reset event (Reset state)
      - Enter select mode
    - Case event is potentiometer change (difficulty select active state)
      - If we are in select mode
        - Get level from event parameter
        - Ensure level is within 1 and 5
        - Set difficulty level
        - Play difficulty change beep by posting audio event
    - Case event is handle touch (countdown start state)
      - Start countdown helper function
    - Case event is handle release
      - If we are in countdown mode
        - Stop the countdown timer
        - Go into select mode
        - Post a stop audio
    - Case event is countdownTimer timeout (play start state)
      - Start Gameplay Helper Function
  - Post Setup Service
    - Post event to itself`,
      supportingModules: [
        {
          id: 'potentiometer',
          name: 'Potentiometer',
          file: 'Potentiometer.c',
          role: 'Configures and samples the 10-bit ADC channel (RB12 / AN12) for difficulty selection with timeout protection.',
          footer: 'RB12 (PIN 23 · AN12) · 10-BIT ADC · 250 µs TIMEOUT',
          pseudocode: `- Potentiometer
  - Init Potentiometer
    - Set PotInitialized to false
    - Disable ADC module
    - Configure RB12 (pin 23) as analog input
    - Reset ADC configuration registers
    - Configure ADC settings:
      - 10-bit unsigned integer output format
      - Internal counter ends sampling and starts conversion
      - Manual sampling start
      - Voltage references set to AVDD and AVSS
      - ADC clock and sample timing parameters
      - Select positive input channel AN12 and negative input AVSS
    - Enable ADC module
    - Set PotInitialized to true
  - Read Potentiometer
    - If PotInitialized is false
      - Return 0
    - Stop sampling and disable ADC module
    - Ensure RB12 / AN12 is configured as analog input
    - Select potentiometer channel AN12 with AVSS reference
    - Configure ADC for manual sampling, manual conversion start, and no channel scanning
    - Re-enable ADC module
    - Clear previous conversion-complete flag
    - Start sampling the potentiometer
    - Wait 50 microseconds (1000 CP0 ticks) for signal acquisition
    - End sampling to start ADC conversion
    - Wait for conversion to complete while checking timeout:
      - If elapsed time reaches POT_ADC_TIMEOUT_TICKS (250 microseconds)
        - Reset ADC module (turn off then on)
        - Increment PotTimeoutCount
        - Return LastPotValue
    - Read 10-bit result from ADC buffer and invert it (1023 - value) so clockwise rotation increases the value
    - Save result in LastPotValue and return it`
        }
      ]
    },
    play: {
      file: 'PlayService.c',
      role: 'Determines valid chops, tracks completed cucumbers, drives the timer arm, and starts dispensing when time expires.',
      events: 'ES_PLAY · ES_BEAM_UNBROKEN · ES_CHOP · TIMER_ARM_TIMER · PLAY_TIMER',
      title: 'PlayService: scoring and round timing',
      explanation: 'A chop is only valid when the game is active, the knife handle is held, and the break-beam indicated a sufficient lift.',
      pseudocode: `- Play Service
  - Post Audio Cue Helper Function
    - Post audio cue passed in to AudioService
  - Init Play Service
    - Save service priority
    - Post init event to Play Service
  - Run Play Service
    - Case event is init
      - Initialize:
        - isPlaying to false
        - handleHeld to false
        - highEnough to false
        - chopCounter to 0
        - treatCount to 0
    - Case event is play (Play state)
      - Set isPlaying to true
      - Set handleHeld to true
      - Set highEnough to IsBeamUnbroken from event checkers
      - Set chopCounter to 0
      - Set treatCount to 0
      - Set cutThreshold to event parameter
      - Make sure cutThreshold is within bounds of 20 and 100 (default to 20 if out of bounds)
      - Show cut progress through LEDs via LEDService helper function
      - Start Timer Arm Helper Function
    - Case event is not playing
      - Set isPlaying to false
      - Set handleHeld to false
      - Set highEnough to false
      - Stop PLAY_TIMER
      - Stop Timer Arm Helper Function
    - Case event is handle touched
      - If isPlaying is true
        - Set handleHeld to true
        - Set highEnough to IsBeamUnbroken from event checkers
    - Case event is handle released
      - Set handleHeld to false
      - Set highEnough to false
    - Case event is beam not broken
      - If isPlaying is true and handleHeld is true
        - Set highEnough to true
    - Case event is chop button pressed
      - If not isPlaying or not handleHeld
        - Do nothing
      - Else if not highEnough
        - Post not high enough audio cue to AudioService
      - Else
        - Increment chopCounter
        - Set highEnough to false
        - If chopCounter >= cutThreshold
          - Increment treatCount
          - Set chopCounter to 0
          - Reset cut progress LEDs via LEDService helper function
          - Flash LEDs for 1000 ms via LEDService helper function
          - Post play finished audio cue to AudioService
        - Else
          - Update cut progress LEDs via LEDService helper function
          - Post chop audio cue to AudioService
    - Case event is timeout
      - If event parameter is TIMER_ARM_TIMER
        - Update Timer Arm Helper Function
      - Else if event parameter is PLAY_TIMER and isPlaying is true
        - Call End Game Helper Function
  - End Game Helper Function
    - Set isPlaying to false
    - Set handleHeld to false
    - Set highEnough to false
    - Stop Timer Arm Helper Function
    - Post not playing event to DeadmanHandling
    - Post endgame audio cue to AudioService
    - Post dispense treats event with treatCount parameter to TREATService
    - If posting to TREATService fails
      - Post reset event to SetupService
  - Start Timer Arm Helper Function
    - Set armElapsedMs to 0
    - Set armPosition to ARM_START_POSITION (100)
    - Move timer arm servo to armPosition
    - Start TIMER_ARM_TIMER for ARM_UPDATE_MS (50 ms)
  - Update Timer Arm Helper Function
    - If not isPlaying
      - Return
    - Add ARM_UPDATE_MS to armElapsedMs (cap at PLAY_DURATION_MS)
    - Calculate nextPosition proportionally based on elapsed play time
    - If nextPosition differs from armPosition
      - Update armPosition to nextPosition
      - Move timer arm servo to armPosition
    - If armElapsedMs < PLAY_DURATION_MS
      - Restart TIMER_ARM_TIMER for ARM_UPDATE_MS (50 ms)
  - Stop Timer Arm Helper Function
    - Stop TIMER_ARM_TIMER
    - Set armPosition to ARM_END_POSITION (0)
    - Move timer arm servo to armPosition
  - Post Play Service
    - Post passed-in event to Play Service`,
      supportingModules: []
    },
    deadman: {
      file: 'DeadmanHandling.c',
      role: 'Rejects chops when the knife is released and allows a three-second re-grab window.',
      events: 'ES_PLAY · ES_HANDLE_RELEASE · ES_HANDLE_TOUCH · DEADMAN_TIMER',
      title: 'DeadmanHandling: release and re-grab logic',
      explanation: 'The gameplay clock keeps running during the grace period. A failed re-grab aborts the round without dispensing rewards.',
      pseudocode: `- Deadman Handling
  - Init Deadman Handling
    - Save service priority
    - Post init event to Deadman Handling service
  - Run Deadman Handling
    - Case event is init
      - Initialize:
        - GameActive to false
        - GraceTimerActive to false
        - HandleTouched to false
      - Stop DEADMAN_TIMER
    - Case event is play
      - Set GameActive to true
      - Set GraceTimerActive to false
      - Stop DEADMAN_TIMER
    - Case event is not playing or reset
      - Set GameActive to false
      - Set GraceTimerActive to false
      - Stop DEADMAN_TIMER
    - Case event is handle touched
      - Set HandleTouched to true
      - Set GraceTimerActive to false
      - Stop DEADMAN_TIMER
      - If GameActive is true
        - Post handle touched event to PlayService
    - Case event is handle released
      - Set HandleTouched to false
      - If GameActive is true
        - Post handle released event to PlayService
        - Set GraceTimerActive to true
        - Start DEADMAN_TIMER for DEADMAN_GRACE_MS (3000 ms)
    - Case event is timeout
      - If event parameter is not DEADMAN_TIMER
        - Do nothing
      - Else if GameActive is true and GraceTimerActive is true and HandleTouched is false
        - Set GraceTimerActive to false
        - Set GameActive to false
        - Post not playing event to PlayService
        - Post handle release idle audio cue to AudioService
        - Post reset event to SetupService
  - Post Deadman Handling
    - Post passed-in event to Deadman Handling service`,
      supportingModules: [
        {
          id: 'cap-sense',
          name: 'Cap Sense',
          file: 'CapSense.c',
          role: 'Low-level CTMU and ADC driver that charges, discharges, and samples the capacitive knife-handle electrode on RB2 (AN4).',
          footer: 'RB2 (PIN 6 · AN4) · CTMU 0.55 µA · 40 µs CHARGE · 250 µs TIMEOUT',
          pseudocode: `- Cap Sense
  - Delay Us Helper Function
    - Record current CP0 timer count
    - Calculate target ticks from microseconds (us * 20)
    - Loop until elapsed CP0 ticks reach target ticks
  - Init Cap Sense
    - Configure RB2 (AN4, pin 6) as analog input
    - Reset CTMU control register
    - Configure CTMU settings:
      - Current source range to 0.55 uA with 0 trim
      - Disable time generation mode
      - Enable edge control and clear edge status bits
    - Enable CTMU module
  - Read Raw Cap Sense
    - Save current ADC channel (CH0SA) and conversion trigger mode (SSRC)
    - Stop sampling and configure ADC for capacitive sensor:
      - Select channel AN4 (RB2)
      - Set manual conversion trigger mode
      - Clear previous conversion-complete flag
    - Start ADC sampling to connect sample capacitor to sensor
    - Discharge sensor and ADC capacitance:
      - Clear CTMU edge status bits and enable discharge circuit
      - Delay 20 microseconds
      - Disable discharge circuit
    - Charge sensor with constant current:
      - Assert CTMU edge 1 status to begin charging
      - Delay CTMU_CHARGE_US (40 microseconds)
      - Clear CTMU edge 1 status to stop charging
    - End ADC sampling to start conversion
    - Wait for conversion to complete while checking timeout:
      - If elapsed time reaches CAP_ADC_TIMEOUT_TICKS (250 microseconds)
        - Reset ADC module (turn off then on) and ensure CTMU is idle
        - Restore saved ADC channel and conversion mode
        - Increment CapTimeoutCount
        - Return LastCapValue
    - Read conversion result from ADC buffer and save to LastCapValue
    - Restore saved ADC channel and conversion mode
    - Return conversion result`
        },
        {
          id: 'knife-cap-sensor',
          name: 'Knife Cap Sensor',
          file: 'KnifeCapSensor.c',
          role: 'Windowed statistical filter that calibrates a baseline and detects confirmed touch/release transitions using mean delta and variance.',
          footer: '2 ms SAMPLE · 30 SAMPLES/WINDOW · 5 CAL WINDOWS · 2 CONFIRM WINDOWS',
          pseudocode: `- Knife Cap Sensor
  - Init Knife Cap Sensor
    - Initialize:
      - sampleCount to 0
      - lastSampleMs to 0
      - clockStarted to false
      - calibrationCount to 0
      - calibrationSum to 0
      - baseline to 0
      - calibrated to false
      - held to false
      - confirmCount to 0
  - Poll Knife Cap Sensor
    - result pointer passed in
    - If result pointer is NULL
      - Return false
    - If clockStarted is false
      - Set lastSampleMs to nowMs
      - Set clockStarted to true
      - Return false
    - If elapsed time since lastSampleMs < KNIFE_SAMPLE_INTERVAL_MS (2 ms)
      - Return false
    - Update lastSampleMs to nowMs
    - Read raw capacitive sensor value and store in samples array at sampleCount
    - Increment sampleCount
    - If sampleCount < KNIFE_NUM_SAMPLES (30)
      - Return false
    - Reset sampleCount to 0
    - Calculate mean across all 30 samples
    - Calculate variance across all 30 samples using the mean
    - Initialize changed to false
    - If calibrated is false
      - Add mean to calibrationSum
      - Increment calibrationCount
      - If calibrationCount >= KNIFE_CALIBRATION_WINDOWS (5)
        - Calculate baseline as average of calibrationSum over 5 windows
        - Set calibrated to true
    - Else (sensor is calibrated)
      - Calculate delta as baseline - mean
      - If held is false
        - If delta <= KNIFE_TOUCH_DELTA_THRESHOLD (-6) and variance >= KNIFE_TOUCH_VARIANCE_THRESHOLD (5000)
          - Increment confirmCount
          - If confirmCount >= KNIFE_CONFIRM_WINDOWS (2)
            - Set held to true
            - Reset confirmCount to 0
            - Set changed to true
        - Else
          - Reset confirmCount to 0
      - Else (held is true)
        - If delta >= KNIFE_RELEASE_DELTA_THRESHOLD (-3) and variance <= KNIFE_RELEASE_VARIANCE_THRESHOLD (280)
          - Increment confirmCount
          - If confirmCount >= KNIFE_CONFIRM_WINDOWS (2)
            - Set held to false
            - Reset confirmCount to 0
            - Set changed to true
        - Else
          - Reset confirmCount to 0
    - Populate result struct fields:
      - mean
      - baseline
      - variance
      - delta (baseline - mean)
      - calibrated
      - held
      - stateChanged (changed)
    - Return true`
        }
      ]
    },
    audio: {
      file: 'AudioService.c',
      role: 'Runs audio cues without blocking the other game services.',
      events: 'ES_AUDIO_* · ES_TIMEOUT / AUDIO_TIMER',
      title: 'AudioService: nonblocking sound cues',
      explanation: 'Timer3 and OC4 generate buzzer tones on RA2. A separate framework timer advances through note sequences with priority-based interruption.',
      pseudocode: `- Audio Service
  - Init Audio Service
    - Save service priority
    - Initialize:
      - CurrentTune to NULL
      - NoteIndex to 0
      - CurrentSoundPriority to 0
    - Configure buzzer PWM hardware:
      - Assign BUZZER_CHANNEL (4) to BUZZER_TIMER (Timer3)
      - Set initial frequency on BUZZER_TIMER to 1000 Hz
      - Set duty cycle on BUZZER_CHANNEL to 0% (silent)
      - Map BUZZER_CHANNEL to output pin RA2
      - Return false if any PWM setup step fails
    - Post init event to Audio Service
  - Post Audio Service
    - Post passed-in event to Audio Service
  - Run Audio Service
    - Case event is init
      - Stop Sound Helper Function
    - Case event is audio difficulty
      - Start Tune Helper Function with TUNE_DIFFICULTY and AUDIO_PRI_EFFECT (1)
    - Case event is audio 3-2-1-go
      - Start Tune Helper Function with TUNE_321GO and AUDIO_PRI_COUNTDOWN (4)
    - Case event is audio chop
      - Start Tune Helper Function with TUNE_CHOP and AUDIO_PRI_EFFECT (1)
    - Case event is audio not high enough
      - Start Tune Helper Function with TUNE_NOT_HIGH and AUDIO_PRI_WARNING (2)
    - Case event is play finished audio
      - Start Tune Helper Function with TUNE_FINISHED and AUDIO_PRI_COMPLETE (3)
    - Case event is audio handle release idle
      - Start Tune Helper Function with TUNE_HANDLE_RELEASE and AUDIO_PRI_GAMEOVER (5)
    - Case event is audio endgame
      - Start Tune Helper Function with TUNE_ENDGAME and AUDIO_PRI_GAMEOVER (5)
    - Case event is audio stop
      - Stop Sound Helper Function
    - Case event is timeout
      - If event parameter is AUDIO_TIMER and CurrentTune is not NULL
        - Increment NoteIndex
        - If NoteIndex < CurrentTune length
          - Play Current Note Helper Function
        - Else
          - Stop Sound Helper Function
  - Start Tune Helper Function
    - If tune is NULL or tune length is 0
      - Return
    - If CurrentTune is not NULL and new priority < CurrentSoundPriority
      - Return (do not interrupt higher-priority sound)
    - Stop Sound Helper Function
    - Set CurrentTune to passed-in tune
    - Set CurrentSoundPriority to passed-in priority
    - Set NoteIndex to 0
    - Play Current Note Helper Function
  - Play Current Note Helper Function
    - If CurrentTune is NULL or NoteIndex >= CurrentTune length
      - Stop Sound Helper Function and return
    - Get current note at NoteIndex
    - If note frequency is 0 (rest)
      - Set buzzer duty cycle to 0%
    - Else
      - Set frequency on BUZZER_TIMER to note frequency (stop sound and return if failed)
      - Set buzzer duty cycle to BUZZER_VOLUME (50%)
    - Start AUDIO_TIMER for note duration in milliseconds
  - Stop Sound Helper Function
    - Set buzzer duty cycle to 0%
    - Stop AUDIO_TIMER
    - Reset CurrentTune to NULL, NoteIndex to 0, and CurrentSoundPriority to 0`,
      supportingModules: []
    },
    treat: {
      file: 'TREATService.c',
      role: 'Alternates the treat servo between open and closed until earned rewards are dispensed.',
      events: 'ES_DISPENSE_TREATS · TREAT_TIMER · ES_RESET',
      title: 'TREATService: dispensing earned treats',
      explanation: 'A small internal state machine times the SG90 open/close positions and posts a reset after the last treat.',
      pseudocode: `- TREAT Service
  - Close Dispenser Helper Function
    - Move treat servo to TREAT_SERVO_CLOSED_POS (0)
  - Finish Dispensing Helper Function
    - Stop TREAT_TIMER
    - Close Dispenser Helper Function
    - Set State to DISPENSER_IDLE
    - Set TreatsRemaining to 0
    - Post reset event to SetupService
  - Open Next Treat Helper Function
    - If TreatsRemaining is 0
      - Finish Dispensing Helper Function and return
    - Move treat servo to TREAT_SERVO_OPEN_POS (100)
    - Set State to DISPENSER_OPEN
    - Start TREAT_TIMER for TREAT_OPEN_MS (350 ms)
  - Init TREAT Service
    - Save service priority
    - Post init event to TREAT Service
  - Run TREAT Service
    - Case event is init or reset
      - Stop TREAT_TIMER
      - Initialize:
        - TreatsRemaining to 0
        - State to DISPENSER_IDLE
      - Close Dispenser Helper Function
    - Case event is dispense treats
      - Stop TREAT_TIMER
      - Close Dispenser Helper Function
      - Set State to DISPENSER_IDLE
      - Set TreatsRemaining to event parameter (cap at MAX_TREATS_PER_GAME of 10)
      - Open Next Treat Helper Function
    - Case event is timeout
      - If event parameter is not TREAT_TIMER
        - Do nothing
      - Else if State is DISPENSER_OPEN
        - Close Dispenser Helper Function
        - Set State to DISPENSER_CLOSED_WAIT
        - Start TREAT_TIMER for TREAT_CLOSED_MS (400 ms)
      - Else if State is DISPENSER_CLOSED_WAIT
        - If TreatsRemaining > 0
          - Decrement TreatsRemaining
        - Open Next Treat Helper Function
  - Post TREAT Service
    - Post passed-in event to TREAT Service`,
      supportingModules: [
        {
          id: 'servo-control',
          name: 'Servo Control',
          file: 'ServoControl.c',
          role: 'Configures Timer2 PWM channels and drives direct positioning and timed sweeps for both the treat dispenser and timer arm servos.',
          note: 'This supporting module is also used in various services for the timer arm control.',
          footer: 'RB3 (OC1 · TIMER ARM) · RB5 (OC2 · TREAT SERVO) · TIMER2 PWM',
          pseudocode: `- Servo Control
  - Init Servo Control
    - Set ServoInitialized to false
    - Run PWM basic setup for 4 channels (return early if setup fails)
    - Assign PWM channels 1 and 2 to Timer2
    - Set initial pulse width for both servos to SERVO_CENTER_TICKS (3750)
    - Map PWM channel 1 to RB3 and channel 2 to RB5
    - Return early if any PWM configuration step fails
    - Reset active flag to false for all sweep entries in sweeps array
    - Set ServoInitialized to true
  - Move Servo
    - If ServoInitialized is false or servo number is out of bounds (not 1 or 2)
      - Return
    - Clamp position to 100 if greater than 100
    - Select pulse width bounds based on servo:
      - If SECOND_SERVO (2), use TREAT_SERVO_MIN_TICKS (2000) to TREAT_SERVO_MAX_TICKS (5500)
      - Else (TIMER_ARM_SERVO), use SERVO_MIN_TICKS (2500) to SERVO_MAX_TICKS (5000)
    - Calculate pulseTicks proportionally from position (0 to 100) within selected bounds
    - Set PWM pulse width on servo channel to pulseTicks
  - Move Timer Arm Servo
    - Call Move Servo for TIMER_ARM_SERVO (1) with passed-in position
  - Move Treat Servo
    - Call Move Servo for SECOND_SERVO (2) with passed-in position
  - Sweep Servo
    - If ServoInitialized is false or servo number is out of bounds (not 1 or 2)
      - Return
    - Clamp startPosition and endPosition to 100 if greater than 100
    - Initialize sweep parameters for selected servo:
      - Set start to startPosition
      - Set end to endPosition
      - Set duration to durationMs
      - Set elapsed to 0
      - Set active to false
    - Move servo immediately to startPosition
    - If durationMs is 0
      - Move servo immediately to endPosition and return
    - Set sweep active flag to true
  - Update Servos
    - If ServoInitialized is false
      - Return
    - For each servo (0 to NUM_SERVOS - 1)
      - If sweep is not active
        - Continue to next servo
      - If elapsed < duration
        - Increment elapsed
      - Calculate interpolated position based on start, end, elapsed, and duration
      - Move servo to calculated position
      - If elapsed >= duration
        - Move servo to exact end position
        - Set sweep active flag to false
  - Is Servo Sweeping
    - If servo number is out of bounds (not 1 or 2)
      - Return false
    - Return active status of selected servo's sweep
  - Sweep Timer Arm Servo
    - Call Sweep Servo for TIMER_ARM_SERVO (1) with passed-in startPosition, endPosition, and durationMs
  - Update Timer Arm Servo
    - Call Update Servos
  - Is Timer Arm Servo Sweeping
    - Return Is Servo Sweeping for TIMER_ARM_SERVO (1)`
        }
      ]
    },
    led: {
      file: 'LEDService.c',
      role: 'Supporting LED module for difficulty, remaining-chop progress, and completion flashes.',
      events: 'LED count · cut progress · CP0 flash interval',
      title: 'LEDService: LED display support',
      explanation: 'Six LEDs are written through the 74HC595 shift register. The mapping from logical bit order to physical LED order depends on the final wiring.',
      pseudocode: `- LED Service
  - Update LED Outputs Helper Function
    - Convert LitLEDCount (0 to 6) into a bitmask pattern
    - Write bitmask pattern to shift register
  - Set Lit Count
    - Clamp count to NUM_GAME_LEDS (6) if greater than 6
    - Set LEDsFlashing to false
    - Set LitLEDCount to count
    - Update LED Outputs Helper Function
  - Show Cut Progress
    - If requiredCuts is 0
      - Set lit count to 0 and return
    - Clamp completedCuts to requiredCuts if greater than requiredCuts
    - Calculate remainingCuts as requiredCuts - completedCuts
    - Scale remainingCuts proportionally to NUM_GAME_LEDS (6), rounding up
    - Set lit count to calculated litCount
  - Turn On All LEDs
    - Set lit count to NUM_GAME_LEDS (6)
  - Decrease Lit LEDs
    - If LitLEDCount > 0
      - Set lit count to LitLEDCount - 1
    - Else
      - Set lit count to 0
  - Start Flashing Helper Function
    - Set LEDsFlashing to true
    - Set FlashState to true
    - Record current CP0 timer count in FlashStartTime and LastFlashTime
    - Set FlashDurationTicks to passed-in durationTicks
    - Write ALL_LEDS_MASK (0x3F) to shift register
  - Flash All LEDs
    - If not already flashing
      - Start Flashing Helper Function with duration 0 (indefinite)
  - Flash For Ms
    - If durationMs is 0
      - Return
    - Convert durationMs to CP0 ticks and call Start Flashing Helper Function
  - Update LED Service
    - If LEDsFlashing is false
      - Return
    - Read current CP0 timer count
    - If FlashDurationTicks is not 0 and elapsed time since FlashStartTime >= FlashDurationTicks
      - Set LEDsFlashing to false
      - Update LED Outputs Helper Function (restores saved LitLEDCount bar)
      - Return
    - If elapsed time since LastFlashTime >= FLASH_INTERVAL_TICKS (250 ms)
      - Update LastFlashTime to current time
      - Toggle FlashState
      - Write ALL_LEDS_MASK (0x3F) or 0x00 to shift register based on FlashState
  - Set LEDs Pulsing
    - Not implemented (no hardware PWM control yet)
  - Set LED Brightness
    - Not implemented
  - Init LED Service
    - Save service priority
    - Post init event to LED Service
  - Run LED Service
    - Return ES_NO_EVENT
  - Post LED Service
    - Post passed-in event to LED Service`,
      supportingModules: [
        {
          id: 'shift-register',
          name: 'Shift Register',
          file: 'ShiftRegister.c',
          role: 'SPI2 hardware driver that shifts 8-bit LED masks into the 74HC595 and pulses the latch pin.',
          footer: 'SPI2 · SDO2 (RB6) · SCK2 (RB15) · LATCH (RB11) · 100 kHz',
          pseudocode: `- Shift Register
  - Shift Register Delay 1ms Helper Function
    - Record current CP0 timer count
    - Loop until elapsed CP0 ticks reach 20000 (approximately 1 ms at 40 MHz SYSCLK)
  - Init Shift Register
    - Reset SPI2 control registers (leave SPI1 unchanged)
    - Apply basic SPI2 configuration
    - Configure SPI2 mode settings:
      - Master mode enabled
      - Standard buffering, middle data sampling, and no hardware slave select
    - Configure SCK2 on RB15 (pin 26) as digital output
    - Map SDO2 to RB6 (pin 15)
    - Set SPI mode 0 (clock idle LOW, active edge on rising edge)
    - Set bit time to 10000 ns (100 kHz clock)
    - Set transfer width to 8 bits
    - Configure latch pin RB11 (pin 22) as digital output driven LOW
    - Clear SPI2 receive overflow flag
    - Enable SPI2 module
  - Write Shift Register
    - Drive latch pin RB11 LOW during transmission
    - Wait until SPI2 transmit buffer is not full
    - Write passed-in byte value to SPI2 transmit buffer
    - Wait until SPI2 receive buffer is full (transmission complete)
    - Read SPI2 buffer into dummy variable to drain receive buffer
    - Pulse latch pin RB11 HIGH, call Shift Register Delay 1ms Helper Function, then drive LOW`
        }
      ]
    }
  };

  const eventDescriptions = {
    setup: [
      ['ES_POTENTIOMETER', 'A change in the potentiometer reading updates the selected difficulty.'],
      ['ES_HANDLE_TOUCH', 'The player grasps the knife handle, initiating the countdown while in selection mode.'],
      ['ES_HANDLE_RELEASE', 'The player releases the knife handle, cancelling the countdown if it is active.'],
      ['COUNTDOWN_TIMER', 'The three-second countdown expires, allowing gameplay to begin.']
    ],

    play: [
      ['ES_PLAY', 'SetupService activates gameplay and supplies the required number of cuts.'],
      ['ES_BEAM_UNBROKEN', 'The infrared beam becomes unobstructed, indicating that the knife has been raised sufficiently.'],
      ['ES_CHOP', 'The chop button is pressed; the service checks the handle and knife position before counting a valid cut.'],
      ['TIMER_ARM_TIMER', 'A recurring 50 ms timeout advances the timer-arm servo position.'],
      ['PLAY_TIMER', 'The 60-second gameplay period expires, ending the round and initiating treat dispensing.']
    ],

    deadman: [
      ['ES_PLAY', 'Notifies the service that a gameplay round has started.'],
      ['ES_HANDLE_RELEASE', 'The knife handle is released, starting the three-second grace period.'],
      ['ES_HANDLE_TOUCH', 'The handle is touched again, cancelling the grace-period timer.'],
      ['DEADMAN_TIMER', 'The three-second grace period expires; the round is cancelled if the handle remains released.']
    ],

    audio: [
      ['ES_AUDIO_*', 'Audio cue events request different sounds, including countdown tones, chopping effects, warnings, and endgame sounds.'],
      ['ES_TIMEOUT / AUDIO_TIMER', 'The current note duration expires, advancing to the next note or ending the sound sequence.']
    ],

    treat: [
      ['ES_DISPENSE_TREATS', 'PlayService requests dispensing and supplies the number of earned treats.'],
      ['TREAT_TIMER', 'Controls the timed opening and closing of the treat-dispenser servo.'],
      ['ES_RESET', 'Returns the dispenser to its idle state and closes the servo.']
    ],

    led: [
      ['LED count', 'Specifies how many of the six indicator LEDs should be illuminated.'],
      ['Cut progress', 'Updates the indicator LEDs to represent the remaining cuts required.'],
      ['CP0 flash interval', 'Controls the 250 ms timing used to flash the LEDs during completion feedback.']
    ]
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderSupportingModules(modules) {
    if (!supportingModulesSection || !supportingModulesList) return;
    if (!modules || modules.length === 0) {
      supportingModulesSection.hidden = true;
      supportingModulesList.innerHTML = '';
      return;
    }
    supportingModulesSection.hidden = false;
    if (supportingModulesSub) {
      supportingModulesSub.textContent = modules.length === 1
        ? '1 supporting hardware module used by this service'
        : `${modules.length} supporting hardware modules used by this service`;
    }
    supportingModulesList.innerHTML = modules.map(mod => {
      const codeId = `supportingCode-${mod.id}`;
      const noteHtml = mod.note
        ? `<div class="supporting-note"><strong>NOTE:</strong>${escapeHtml(mod.note)}</div>`
        : '';
      return `
        <article class="supporting-card">
          <div class="supporting-topbar">
            <div class="supporting-topbar-left">
              <div class="code-dots" aria-hidden="true"><span></span><span></span><span></span></div>
              <div class="supporting-title-group">
                <span class="supporting-module-name">${escapeHtml(mod.name)}</span>
                <span class="supporting-module-file">${escapeHtml(mod.file)}</span>
              </div>
            </div>
            <button class="copy-code" type="button" data-copy-target="${codeId}" aria-label="Copy ${escapeHtml(mod.name)} pseudocode">COPY ↗</button>
          </div>
          <div class="supporting-role-bar">${escapeHtml(mod.role)}</div>
          ${noteHtml}
          <div class="supporting-pseudo-label"><span>SUPPORTING MODULE PSEUDOCODE</span><span>NOT COMPILED C</span></div>
          <pre id="${codeId}"><code>${escapeHtml(mod.pseudocode)}</code></pre>
          <div class="supporting-footer"><span>${escapeHtml(mod.footer)}</span><span>SUPPORTING MODULE</span></div>
        </article>
      `;
    }).join('');
  }

  
function renderServiceGuide() {
  if (!serviceSelect || !servicePseudocode) return;

  const selectedService = serviceGuides[serviceSelect.value]
    ? serviceSelect.value
    : 'setup';

  const guide = serviceGuides[selectedService];

  serviceFileName.textContent = guide.file;
  servicePseudocode.textContent = guide.pseudocode;
  serviceRole.textContent = guide.role;
  serviceEvents.textContent = guide.events;
  serviceExplanationTitle.textContent = guide.title;
  serviceExplanation.textContent = guide.explanation;

  // Update the event explanations for the selected service.
  if (serviceEventDescriptions) {
    const descriptions = eventDescriptions[selectedService] || [];

    serviceEventDescriptions.innerHTML = descriptions.map(
      ([eventName, description]) => `
        <p>
          <strong>${escapeHtml(eventName)}:</strong>
          ${escapeHtml(description)}
        </p>
      `
    ).join('');
  }

  renderSupportingModules(guide.supportingModules);
}

  if (serviceSelect) {
    serviceSelect.addEventListener('change', renderServiceGuide);
    renderServiceGuide();
  }

  // Copy code example (delegated so dynamically rendered supporting modules also work).
  document.addEventListener('click', async e => {
    const button = e.target.closest('[data-copy-target]');
    if (!button) return;
    const target = document.getElementById(button.dataset.copyTarget);
    if (!target) return;
    try {
      await navigator.clipboard.writeText(target.innerText);
      const old = button.textContent;
      button.textContent = 'COPIED ✓';
      setTimeout(() => { button.textContent = old; }, 1300);
    } catch (err) {
      // Clipboard permission is not always available from file:// URLs.
      button.textContent = 'SELECT CODE TO COPY';
    }
  });
})();
