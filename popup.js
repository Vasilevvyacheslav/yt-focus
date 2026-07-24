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
    if (locked) {
        mainContainer.style.pointerEvents = 'none';
        mainContainer.style.opacity = '0.5';
        mainContainer.style.filter = 'grayscale(100%)';
        console.log('🔒 Настройки заблокированы');
    } else {
        mainContainer.style.pointerEvents = 'auto';
        mainContainer.style.opacity = '1';
        mainContainer.style.filter = 'none';
        console.log('🔓 Настройки разблокированы');
    }
}

function checkPassword() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['protectionPassword'], (result) => {
            if (!result.protectionPassword) {
                resolve(true);
                return;
            }
            const userInput = prompt('🔒 Введите пароль:');
            if (userInput === null) {
                resolve(false);
                return;
            }
            if (userInput === result.protectionPassword) {
                resolve(true);
            } else {
                alert('❌ Неверный пароль!');
                resolve(false);
            }
        });
    });
}

function setupPasswordProtection() {
    const lockBtn = document.getElementById('lock-btn');
    const unlockBtn = document.getElementById('unlock-btn');
    const setPasswordBtn = document.getElementById('set-password-btn');
    const passwordInput = document.getElementById('password-input');
    const passwordStatus = document.getElementById('password-status');
    const passwordStatusIcon = document.getElementById('password-status-icon');

    // Загружаем текущее состояние
    chrome.storage.local.get(['protectionPassword', 'isLocked'], (result) => {
        if (result.protectionPassword) {
            passwordStatus.textContent = '✅ Пароль установлен';
            passwordStatus.style.color = '#28a745';
            if (passwordStatusIcon) passwordStatusIcon.textContent = '🟢';
        }
        if (result.isLocked) {
            toggleLock(true);
            lockBtn.style.display = 'none';
            unlockBtn.style.display = 'block';
        }
    });

    // Кнопка блокировки
    lockBtn.addEventListener('click', async () => {
        if (await checkPassword()) {
            toggleLock(true);
            chrome.storage.local.set({ isLocked: true });
            lockBtn.style.display = 'none';
            unlockBtn.style.display = 'block';
            alert('✅ Настройки заблокированы!');
        }
    });

    // Кнопка разблокировки
    unlockBtn.addEventListener('click', async () => {
        if (await checkPassword()) {
            toggleLock(false);
            chrome.storage.local.set({ isLocked: false });
            lockBtn.style.display = 'block';
            unlockBtn.style.display = 'none';
            alert('✅ Настройки разблокированы!');
        }
    });

    // Кнопка установки пароля
    setPasswordBtn.addEventListener('click', () => {
        const inputContainer = document.getElementById('password-input-container');
        inputContainer.style.display = inputContainer.style.display === 'none' ? 'block' : 'none';

        if (inputContainer.style.display === 'block') {
            const password = passwordInput.value.trim();
            if (password.length >= 4) {
                const confirm = prompt('Подтвердите пароль:');
                if (confirm === password) {
                    chrome.storage.local.set({ protectionPassword: password }, () => {
                        alert('✅ Пароль установлен!');
                        passwordInput.value = '';
                        inputContainer.style.display = 'none';
                        passwordStatus.textContent = '✅ Пароль установлен';
                        passwordStatus.style.color = '#28a745';
                        if (passwordStatusIcon) passwordStatusIcon.textContent = '🟢';
                    });
                } else {
                    alert('❌ Пароли не совпадают');
                }
            } else {
                alert('⚠️ Пароль должен содержать минимум 4 символа');
            }
        }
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

