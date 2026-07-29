import { getActiveTabURL } from "./utils.js";

const DEFAULT = {
  onSwitch: false,
  reqBlur: 50,
  greyscale: 100,
  brightness: 100, //0 - 200 | 100 = 0
  sepia: 0,
  focusHome: true,
  isCommentsHidden: false,
  isReqHidden: false,
  isShortsHidden: false,
  shortsTimer: true,
  lowercase: true,
} 

let 
onSwitch, 
reqBlur,
greyscale, 
brightness,
sepia,
focusHome,
isCommentsHidden,
isReqHidden,
isShortsHidden,
shortsTimer,
lowercase

const addMenuSaveActivity = () => {

  const elements = document.getElementsByClassName('menu-item');
  for (let i = 0; i < elements.length; i++) {
    if (i === 0)
      elements[i].addEventListener('change', () => saveState());
    else {
      const element = elements[i].shadowRoot;
      element.querySelector("input")
      .addEventListener('change', saveState)

      const buttons = element.querySelectorAll("button");
      if(buttons.length) {
        buttons.forEach((button) => {
          button.addEventListener('click', saveState)
        })
      }
    }
    
  }
}

const addListeners = () => {
  const lightSwitch = document.getElementById("on-off");

  lightSwitch.addEventListener('change', function() {
    if(!this.checked) {
      document.getElementById("cover").style.display = "block";
    } else {
      document.getElementById("cover").style.display = "none";
    }
  })

  addMenuSaveActivity();

}

const setState = (state) => {

  onSwitch.checked = state.onSwitch;
  reqBlur.value = state.reqBlur;
  greyscale.value = state.greyscale;
  brightness.value = state.brightness;
  sepia.value = state.sepia;
  focusHome.checked = state.focusHome;
  isCommentsHidden.checked = state.isCommentsHidden;
  isReqHidden.checked = state.isReqHidden;
  isShortsHidden.checked = state.isShortsHidden;
  shortsTimer.checked = state.shortsTimer;
  lowercase.checked = state.lowercase;

  const elements = document.querySelectorAll('option-slider');
  for (let i = 0; i < elements.length; i++) {
      elements[i].shadowRoot.querySelector("input")
        .dispatchEvent(new Event('input'));
  }

  if(!onSwitch.checked) {
    document.getElementById("cover").style.display = "block"
  }
}

const saveState = async () => {

  const activeTab = await getActiveTabURL();

  const state = {
    onSwitch: onSwitch.checked, 
    reqBlur: reqBlur.value,
    greyscale: greyscale.value, 
    brightness: brightness.value,
    sepia: sepia.value,
    focusHome: focusHome.checked,
    isCommentsHidden: isCommentsHidden.checked,
    isReqHidden: isReqHidden.checked,
    isShortsHidden: isShortsHidden.checked,
  shortsTimer: shortsTimer.checked,
    lowercase: lowercase.checked,
    fromTab: activeTab.id, 
  }

  chrome.storage.sync.set({ state })
}

const loadState = () => {
  chrome.storage.sync.get(["state"]).then((result) => {
    
    if(!result.state) {
      setState(DEFAULT);
    } else {
      setState(result.state);
    }
  });
}

// ========== ФУНКЦИЯ ЗАЩИТЫ ПАРОЛЕМ ==========

function toggleLock(locked) {
    const mainContainer = document.getElementById("main");
    const header = document.getElementById("header");

    if (locked) {
        mainContainer.style.pointerEvents = 'none';
        mainContainer.style.opacity = '0.5';
        mainContainer.style.filter = 'grayscale(100%)';

        // Также блокируем header (где находится переключатель)
        header.style.pointerEvents = 'none';
        header.style.opacity = '0.5';
        header.style.filter = 'grayscale(100%)';

        console.log(' Настройки заблокированы');
    } else {
        mainContainer.style.pointerEvents = 'auto';
        mainContainer.style.opacity = '1';
        mainContainer.style.filter = 'none';

        // Разблокируем header
        header.style.pointerEvents = 'auto';
        header.style.opacity = '1';
        header.style.filter = 'none';

        console.log('🔓 Настройки разблокированы');
    }
}

function checkPassword() {
    return new Promise((resolve) => {
        const passwordInput = document.getElementById('password-input');
        const userInput = passwordInput.value.trim().toLowerCase();

        chrome.storage.local.get(['challengeText'], (result) => {
            const challengeText = result.challengeText;

            // Если вызов ещё не установлен, блокируем действие и просим установить
            if (!challengeText) {
                alert('⚠️ Сначала установите текстовый вызов!\n\nНажмите кнопку "Установить пароль"');
                resolve(false);
                return;
            }

            if (userInput === challengeText.toLowerCase()) {
                resolve(true);
            } else {
                alert(`❌ Неверный текстовый вызов!\n\nВведите: "${challengeText}"`);
                resolve(false);
            }
        });
    });
}

function setupPasswordProtection() {
    const lockBtn = document.getElementById('lock-btn');
    const unlockBtn = document.getElementById('unlock-btn');
    const changeChallengeBtn = document.getElementById('change-challenge-btn');
    const passwordInput = document.getElementById('password-input');
    const passwordStatus = document.getElementById('password-status');
    const passwordStatusIcon = document.getElementById('password-status-icon');
    const inputContainer = document.getElementById('password-input-container');
    const confirmPasswordBtn = document.getElementById('confirm-password-btn');
    const challengeDisplay = document.getElementById('challenge-text-display');

    let currentAction = null; // 'lock' или 'unlock'

    // Загружаем текущее состояние
    chrome.storage.local.get(['challengeText', 'isLocked'], (result) => {
        const challengeText = result.challengeText;

        // Всегда обновляем отображение текстового вызова
        if (challengeDisplay) {
            challengeDisplay.textContent = challengeText || 'Не установлен';
        }

        if (result.isLocked) {
            toggleLock(true);
            lockBtn.style.display = 'none';
            if (changeChallengeBtn) changeChallengeBtn.style.display = 'none';
            unlockBtn.style.display = 'block';
            passwordStatus.textContent = '🔒 Настройки заблокированы';
            passwordStatus.style.color = '#ff4444';
            if (passwordStatusIcon) passwordStatusIcon.textContent = '🔴';
        } else {
            if (challengeText) {
                passwordStatus.textContent = `🟢 Текстовый вызов: "${challengeText}"`;
                passwordStatus.style.color = '#28a745';
                if (passwordStatusIcon) passwordStatusIcon.textContent = '🟢';
            } else {
                passwordStatus.textContent = '⚪ Текстовый вызов не установлен';
                passwordStatus.style.color = '#888';
                if (passwordStatusIcon) passwordStatusIcon.textContent = '⚪';
            }
        }
    });

    // Кнопка "Сменить вызов" - позволяет изменить без проверки старого
    if (changeChallengeBtn) {
        changeChallengeBtn.addEventListener('click', () => {
            chrome.storage.local.get(['challengeText'], (result) => {
                const current = result.challengeText || '';

                const newChallenge = prompt(
                    'Введите текстовый вызов для разблокировки настроек:\n(Оставьте пустым и нажмите ОК, чтобы удалить)',
                    current
                );

                if (newChallenge !== null) {
                    const trimmed = newChallenge.trim();

                    if (trimmed.length > 0) {
                        chrome.storage.local.set({ challengeText: trimmed }, () => {
                            if (challengeDisplay) challengeDisplay.textContent = trimmed;
                            passwordStatus.textContent = `🟢 Текстовый вызов: "${trimmed}"`;
                            passwordStatus.style.color = '#28a745';
                            if (passwordStatusIcon) passwordStatusIcon.textContent = '🟢';
                            alert(`✅ Текстовый вызов установлен: "${trimmed}"`);
                        });
                    } else {
                        chrome.storage.local.remove('challengeText', () => {
                            if (challengeDisplay) challengeDisplay.textContent = 'Не установлен';
                            passwordStatus.textContent = ' Текстовый вызов не установлен';
                            passwordStatus.style.color = '#888';
                            if (passwordStatusIcon) passwordStatusIcon.textContent = '⚪';
                            alert('✅ Текстовый вызов удалён');
                        });
                    }
                }
            });
        });
    }

    // Единый обработчик для кнопки "Подтвердить"
    confirmPasswordBtn.addEventListener('click', () => {
        const userInput = passwordInput.value.trim();

        chrome.storage.local.get(['challengeText'], (result) => {
            const challengeText = result.challengeText;

            // Если вызов не установлен И мы блокируем — устанавливаем его
            if (!challengeText && currentAction === 'lock') {
                if (userInput.length === 0) {
                    alert('⚠️ Введите текстовый вызов!\n\nЭто слово нужно будет вводить для разблокировки настроек.');
                    return;
                }

                // Сохраняем новый вызов И блокируем
                chrome.storage.local.set({ challengeText: userInput, isLocked: true }, () => {
                    toggleLock(true);
                    lockBtn.style.display = 'none';
                    if (changeChallengeBtn) changeChallengeBtn.style.display = 'none';
                    unlockBtn.style.display = 'block';

                    if (challengeDisplay) challengeDisplay.textContent = userInput;
                    passwordStatus.textContent = `🔒 Настройки заблокированы`;
                    passwordStatus.style.color = '#ff4444';
                    if (passwordStatusIcon) passwordStatusIcon.textContent = '';

                    passwordInput.value = '';
                    inputContainer.style.display = 'none';
                    currentAction = null;

                    alert(`✅ Текстовый вызов установлен: "${userInput}"\nНастройки заблокированы!`);
                });
                return;
            }

            // Если вызов не установлен И мы разблокируем — ошибка
            if (!challengeText && currentAction === 'unlock') {
                alert('⚠️ Текстовый вызов не установлен!');
                return;
            }

            // Проверяем правильность ввода (только для разблокировки)
            if (currentAction === 'unlock') {
                if (userInput.toLowerCase() === challengeText.toLowerCase()) {
                    toggleLock(false);
                    chrome.storage.local.set({ isLocked: false });
                    lockBtn.style.display = 'block';
                    if (changeChallengeBtn) changeChallengeBtn.style.display = 'block';
                    unlockBtn.style.display = 'none';
                    passwordStatus.textContent = ` Текстовый вызов: "${challengeText}"`;
                    passwordStatus.style.color = '#28a745';
                    if (passwordStatusIcon) passwordStatusIcon.textContent = '🟢';

                    passwordInput.value = '';
                    inputContainer.style.display = 'none';
                    currentAction = null;

                    alert('✅ Настройки разблокированы!');
                } else {
                    alert(`❌ Неверный текстовый вызов!\n\nВведите: "${challengeText}"`);
                    passwordInput.value = '';
                    passwordInput.focus();
                }
            } else if (currentAction === 'lock') {
                // Для блокировки просто блокируем (пароль не требуется)
                toggleLock(true);
                chrome.storage.local.set({ isLocked: true });
                lockBtn.style.display = 'none';
                if (changeChallengeBtn) changeChallengeBtn.style.display = 'none';
                unlockBtn.style.display = 'block';
                passwordStatus.textContent = '🔒 Настройки заблокированы';
                passwordStatus.style.color = '#ff4444';
                if (passwordStatusIcon) passwordStatusIcon.textContent = '🔴';

                passwordInput.value = '';
                inputContainer.style.display = 'none';
                currentAction = null;

                alert('✅ Настройки заблокированы!');
            }
        });
    });

    // Кнопка блокировки
    lockBtn.addEventListener('click', () => {
        chrome.storage.local.get(['challengeText'], (result) => {
            const challengeText = result.challengeText;

            if (!challengeText) {
                // Первый раз - нужно установить текстовый вызов
                currentAction = 'lock';
                inputContainer.style.display = 'block';
                passwordInput.value = '';
                passwordInput.focus();
            } else {
                // Вызов уже установлен - просто блокируем без пароля
                toggleLock(true);
                chrome.storage.local.set({ isLocked: true });
                lockBtn.style.display = 'none';
                if (changeChallengeBtn) changeChallengeBtn.style.display = 'none';
                unlockBtn.style.display = 'block';
                passwordStatus.textContent = '🔒 Настройки заблокированы';
                passwordStatus.style.color = '#ff4444';
                if (passwordStatusIcon) passwordStatusIcon.textContent = '🔴';
                alert('✅ Настройки заблокированы!');
            }
        });
    });

    // Кнопка разблокировки
    unlockBtn.addEventListener('click', () => {
        currentAction = 'unlock';
        inputContainer.style.display = 'block';
        passwordInput.value = '';
        passwordInput.focus();
    });
}

document.addEventListener("DOMContentLoaded", async () => {
  // const activeTab = await getActiveTabURL();
  // let pathname = activeTab.pathname.split("/")[1];

  onSwitch = document.getElementById("on-off");
  reqBlur = document.querySelector('option-slider[name="recommendation blur"]')
    .shadowRoot.querySelector("input");
  greyscale = document.querySelector('option-slider[name="thumbnail greyscale"]')
    .shadowRoot.querySelector("input");
  brightness = document.querySelector('option-slider[name="video brightness"]')
    .shadowRoot.querySelector("input");
  sepia = document.querySelector('option-slider[name="video sepia"]')
    .shadowRoot.querySelector("input");
  focusHome = document.querySelector('option-checkbox[id="focus-page"]')
    .shadowRoot.querySelector("input");
  isCommentsHidden = document.querySelector('option-checkbox[id="hide-comments"]')
    .shadowRoot.querySelector("input");
  isReqHidden = document.querySelector('option-checkbox[id="hide-reqs"]')
    .shadowRoot.querySelector("input");
  isShortsHidden = document.querySelector('option-checkbox[id="hide-shorts"]')
    .shadowRoot.querySelector("input");
  shortsTimer = document.querySelector('option-checkbox[id="shorts-timer"]')
    .shadowRoot.querySelector("input");
  lowercase = document.querySelector('option-checkbox[id="lowercase"]')
    .shadowRoot.querySelector("input");

  
  loadState();
  addListeners();
  setupPasswordProtection(); // Добавляем защиту паролем
});

