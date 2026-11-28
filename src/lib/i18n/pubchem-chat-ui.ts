import type { Locale } from "./types";

/**
 * UI strings for attaching a PubChem compound to the AI chat (Phase 3), in every supported locale. Typed as
 * `Record<Locale, …>` with a shared key set, so a missing locale or key is a compile error.
 *
 * English is the source. The other eleven are machine-translated and pending native-speaker review (same status as the
 * account UI, docs/testing/I18N_REVIEW.md). `{cid}` is the only placeholder.
 */
export interface PubChemChatUi {
  /** Chat: opens the compound-selection form. */
  pubchem_ctx_add: string;
  /** Chat: clears the selected compound. */
  pubchem_ctx_remove: string;
  /** Compound page: sends the compound to the AI chat. */
  pubchem_ctx_ask_ai: string;
  /** Chat: the visible selected-compound label; contains `{cid}`. */
  pubchem_ctx_selected: string;
  pubchem_ctx_cid_label: string;
  pubchem_ctx_confirm: string;
  pubchem_ctx_find: string;
  pubchem_ctx_invalid: string;
  /** Aggregate notice when any field was left out of the AI context. */
  pubchem_ctx_notice: string;
  pubchem_err_not_found: string;
  pubchem_err_unavailable: string;
  pubchem_err_rate_limited: string;
  pubchem_err_invalid: string;
}

export const PUBCHEM_CHAT_UI: Record<Locale, PubChemChatUi> = {
  en: {
    pubchem_ctx_add: "Add compound context",
    pubchem_ctx_remove: "Remove context",
    pubchem_ctx_ask_ai: "Ask AI about this compound",
    pubchem_ctx_selected: "PubChem compound · CID {cid}",
    pubchem_ctx_cid_label: "PubChem CID",
    pubchem_ctx_confirm: "Add",
    pubchem_ctx_find: "Find a compound",
    pubchem_ctx_invalid: "Enter a positive whole number.",
    pubchem_ctx_notice: "Some PubChem fields were not included in the AI context.",
    pubchem_err_not_found: "PubChem has no compound with that ID. Remove the context or choose another.",
    pubchem_err_unavailable: "PubChem data is temporarily unavailable. Try again, or remove the context.",
    pubchem_err_rate_limited: "Too many compound lookups. Try again in a moment.",
    pubchem_err_invalid: "That compound selection is not valid. Remove the context and choose again.",
  },
  tr: {
    pubchem_ctx_add: "Bileşik bağlamı ekle",
    pubchem_ctx_remove: "Bağlamı kaldır",
    pubchem_ctx_ask_ai: "Yapay zekâya bu bileşiği sor",
    pubchem_ctx_selected: "PubChem bileşiği · CID {cid}",
    pubchem_ctx_cid_label: "PubChem CID",
    pubchem_ctx_confirm: "Ekle",
    pubchem_ctx_find: "Bileşik bul",
    pubchem_ctx_invalid: "Pozitif bir tam sayı girin.",
    pubchem_ctx_notice: "Bazı PubChem alanları yapay zekâ bağlamına dahil edilmedi.",
    pubchem_err_not_found: "PubChem'de bu kimliğe sahip bir bileşik yok. Bağlamı kaldırın veya başka bir tane seçin.",
    pubchem_err_unavailable: "PubChem verileri geçici olarak kullanılamıyor. Tekrar deneyin veya bağlamı kaldırın.",
    pubchem_err_rate_limited: "Çok fazla bileşik sorgusu yapıldı. Biraz sonra tekrar deneyin.",
    pubchem_err_invalid: "Bu bileşik seçimi geçerli değil. Bağlamı kaldırıp yeniden seçin.",
  },
  de: {
    pubchem_ctx_add: "Verbindungskontext hinzufügen",
    pubchem_ctx_remove: "Kontext entfernen",
    pubchem_ctx_ask_ai: "KI zu dieser Verbindung fragen",
    pubchem_ctx_selected: "PubChem-Verbindung · CID {cid}",
    pubchem_ctx_cid_label: "PubChem-CID",
    pubchem_ctx_confirm: "Hinzufügen",
    pubchem_ctx_find: "Verbindung suchen",
    pubchem_ctx_invalid: "Geben Sie eine positive ganze Zahl ein.",
    pubchem_ctx_notice: "Einige PubChem-Felder wurden nicht in den KI-Kontext aufgenommen.",
    pubchem_err_not_found: "PubChem kennt keine Verbindung mit dieser ID. Entfernen Sie den Kontext oder wählen Sie eine andere.",
    pubchem_err_unavailable: "Die PubChem-Daten sind vorübergehend nicht verfügbar. Versuchen Sie es erneut oder entfernen Sie den Kontext.",
    pubchem_err_rate_limited: "Zu viele Verbindungsabfragen. Bitte gleich noch einmal versuchen.",
    pubchem_err_invalid: "Diese Verbindungsauswahl ist ungültig. Entfernen Sie den Kontext und wählen Sie neu.",
  },
  es: {
    pubchem_ctx_add: "Añadir contexto de compuesto",
    pubchem_ctx_remove: "Quitar contexto",
    pubchem_ctx_ask_ai: "Preguntar a la IA sobre este compuesto",
    pubchem_ctx_selected: "Compuesto de PubChem · CID {cid}",
    pubchem_ctx_cid_label: "CID de PubChem",
    pubchem_ctx_confirm: "Añadir",
    pubchem_ctx_find: "Buscar un compuesto",
    pubchem_ctx_invalid: "Introduce un número entero positivo.",
    pubchem_ctx_notice: "Algunos campos de PubChem no se incluyeron en el contexto de la IA.",
    pubchem_err_not_found: "PubChem no tiene ningún compuesto con ese ID. Quita el contexto o elige otro.",
    pubchem_err_unavailable: "Los datos de PubChem no están disponibles temporalmente. Inténtalo de nuevo o quita el contexto.",
    pubchem_err_rate_limited: "Demasiadas consultas de compuestos. Inténtalo de nuevo en un momento.",
    pubchem_err_invalid: "Esa selección de compuesto no es válida. Quita el contexto y elige de nuevo.",
  },
  pt: {
    pubchem_ctx_add: "Adicionar contexto de composto",
    pubchem_ctx_remove: "Remover contexto",
    pubchem_ctx_ask_ai: "Perguntar à IA sobre este composto",
    pubchem_ctx_selected: "Composto do PubChem · CID {cid}",
    pubchem_ctx_cid_label: "CID do PubChem",
    pubchem_ctx_confirm: "Adicionar",
    pubchem_ctx_find: "Encontrar um composto",
    pubchem_ctx_invalid: "Digite um número inteiro positivo.",
    pubchem_ctx_notice: "Alguns campos do PubChem não foram incluídos no contexto da IA.",
    pubchem_err_not_found: "O PubChem não tem nenhum composto com esse ID. Remova o contexto ou escolha outro.",
    pubchem_err_unavailable: "Os dados do PubChem estão temporariamente indisponíveis. Tente novamente ou remova o contexto.",
    pubchem_err_rate_limited: "Muitas consultas de compostos. Tente novamente em instantes.",
    pubchem_err_invalid: "Essa seleção de composto não é válida. Remova o contexto e escolha novamente.",
  },
  ko: {
    pubchem_ctx_add: "화합물 컨텍스트 추가",
    pubchem_ctx_remove: "컨텍스트 제거",
    pubchem_ctx_ask_ai: "이 화합물에 대해 AI에게 질문",
    pubchem_ctx_selected: "PubChem 화합물 · CID {cid}",
    pubchem_ctx_cid_label: "PubChem CID",
    pubchem_ctx_confirm: "추가",
    pubchem_ctx_find: "화합물 찾기",
    pubchem_ctx_invalid: "양의 정수를 입력하세요.",
    pubchem_ctx_notice: "일부 PubChem 필드는 AI 컨텍스트에 포함되지 않았습니다.",
    pubchem_err_not_found: "해당 ID의 화합물이 PubChem에 없습니다. 컨텍스트를 제거하거나 다른 화합물을 선택하세요.",
    pubchem_err_unavailable: "PubChem 데이터를 일시적으로 사용할 수 없습니다. 다시 시도하거나 컨텍스트를 제거하세요.",
    pubchem_err_rate_limited: "화합물 조회가 너무 많습니다. 잠시 후 다시 시도하세요.",
    pubchem_err_invalid: "화합물 선택이 올바르지 않습니다. 컨텍스트를 제거하고 다시 선택하세요.",
  },
  ja: {
    pubchem_ctx_add: "化合物コンテキストを追加",
    pubchem_ctx_remove: "コンテキストを削除",
    pubchem_ctx_ask_ai: "この化合物についてAIに質問",
    pubchem_ctx_selected: "PubChem 化合物 · CID {cid}",
    pubchem_ctx_cid_label: "PubChem CID",
    pubchem_ctx_confirm: "追加",
    pubchem_ctx_find: "化合物を探す",
    pubchem_ctx_invalid: "正の整数を入力してください。",
    pubchem_ctx_notice: "一部の PubChem フィールドは AI のコンテキストに含まれていません。",
    pubchem_err_not_found: "そのIDの化合物は PubChem にありません。コンテキストを削除するか、別の化合物を選んでください。",
    pubchem_err_unavailable: "PubChem のデータは一時的に利用できません。再試行するか、コンテキストを削除してください。",
    pubchem_err_rate_limited: "化合物の検索回数が多すぎます。しばらくしてからもう一度お試しください。",
    pubchem_err_invalid: "その化合物の選択は無効です。コンテキストを削除して選び直してください。",
  },
  fr: {
    pubchem_ctx_add: "Ajouter un contexte de composé",
    pubchem_ctx_remove: "Retirer le contexte",
    pubchem_ctx_ask_ai: "Interroger l'IA sur ce composé",
    pubchem_ctx_selected: "Composé PubChem · CID {cid}",
    pubchem_ctx_cid_label: "CID PubChem",
    pubchem_ctx_confirm: "Ajouter",
    pubchem_ctx_find: "Trouver un composé",
    pubchem_ctx_invalid: "Saisissez un nombre entier positif.",
    pubchem_ctx_notice: "Certains champs PubChem n'ont pas été inclus dans le contexte de l'IA.",
    pubchem_err_not_found: "PubChem ne contient aucun composé avec cet identifiant. Retirez le contexte ou choisissez-en un autre.",
    pubchem_err_unavailable: "Les données PubChem sont momentanément indisponibles. Réessayez ou retirez le contexte.",
    pubchem_err_rate_limited: "Trop de recherches de composés. Réessayez dans un instant.",
    pubchem_err_invalid: "Cette sélection de composé n'est pas valide. Retirez le contexte et choisissez à nouveau.",
  },
  ru: {
    pubchem_ctx_add: "Добавить контекст соединения",
    pubchem_ctx_remove: "Убрать контекст",
    pubchem_ctx_ask_ai: "Спросить ИИ об этом соединении",
    pubchem_ctx_selected: "Соединение PubChem · CID {cid}",
    pubchem_ctx_cid_label: "CID PubChem",
    pubchem_ctx_confirm: "Добавить",
    pubchem_ctx_find: "Найти соединение",
    pubchem_ctx_invalid: "Введите положительное целое число.",
    pubchem_ctx_notice: "Некоторые поля PubChem не были включены в контекст ИИ.",
    pubchem_err_not_found: "В PubChem нет соединения с таким идентификатором. Уберите контекст или выберите другое соединение.",
    pubchem_err_unavailable: "Данные PubChem временно недоступны. Повторите попытку или уберите контекст.",
    pubchem_err_rate_limited: "Слишком много запросов соединений. Повторите чуть позже.",
    pubchem_err_invalid: "Выбор соединения недействителен. Уберите контекст и выберите заново.",
  },
  zh: {
    pubchem_ctx_add: "添加化合物上下文",
    pubchem_ctx_remove: "移除上下文",
    pubchem_ctx_ask_ai: "就此化合物询问 AI",
    pubchem_ctx_selected: "PubChem 化合物 · CID {cid}",
    pubchem_ctx_cid_label: "PubChem CID",
    pubchem_ctx_confirm: "添加",
    pubchem_ctx_find: "查找化合物",
    pubchem_ctx_invalid: "请输入正整数。",
    pubchem_ctx_notice: "部分 PubChem 字段未包含在 AI 上下文中。",
    pubchem_err_not_found: "PubChem 中没有该 ID 的化合物。请移除上下文或选择其他化合物。",
    pubchem_err_unavailable: "PubChem 数据暂时不可用。请重试或移除上下文。",
    pubchem_err_rate_limited: "化合物查询过于频繁，请稍后再试。",
    pubchem_err_invalid: "该化合物选择无效。请移除上下文并重新选择。",
  },
  it: {
    pubchem_ctx_add: "Aggiungi contesto del composto",
    pubchem_ctx_remove: "Rimuovi contesto",
    pubchem_ctx_ask_ai: "Chiedi all'IA di questo composto",
    pubchem_ctx_selected: "Composto PubChem · CID {cid}",
    pubchem_ctx_cid_label: "CID PubChem",
    pubchem_ctx_confirm: "Aggiungi",
    pubchem_ctx_find: "Trova un composto",
    pubchem_ctx_invalid: "Inserisci un numero intero positivo.",
    pubchem_ctx_notice: "Alcuni campi PubChem non sono stati inclusi nel contesto dell'IA.",
    pubchem_err_not_found: "PubChem non ha alcun composto con questo ID. Rimuovi il contesto o scegline un altro.",
    pubchem_err_unavailable: "I dati PubChem non sono temporaneamente disponibili. Riprova o rimuovi il contesto.",
    pubchem_err_rate_limited: "Troppe ricerche di composti. Riprova tra un momento.",
    pubchem_err_invalid: "Questa selezione del composto non è valida. Rimuovi il contesto e scegli di nuovo.",
  },
  hi: {
    pubchem_ctx_add: "यौगिक संदर्भ जोड़ें",
    pubchem_ctx_remove: "संदर्भ हटाएँ",
    pubchem_ctx_ask_ai: "इस यौगिक के बारे में AI से पूछें",
    pubchem_ctx_selected: "PubChem यौगिक · CID {cid}",
    pubchem_ctx_cid_label: "PubChem CID",
    pubchem_ctx_confirm: "जोड़ें",
    pubchem_ctx_find: "यौगिक खोजें",
    pubchem_ctx_invalid: "एक धनात्मक पूर्ण संख्या दर्ज करें।",
    pubchem_ctx_notice: "कुछ PubChem फ़ील्ड AI संदर्भ में शामिल नहीं किए गए।",
    pubchem_err_not_found: "PubChem में इस ID का कोई यौगिक नहीं है। संदर्भ हटाएँ या कोई और चुनें।",
    pubchem_err_unavailable: "PubChem डेटा अस्थायी रूप से उपलब्ध नहीं है। फिर कोशिश करें या संदर्भ हटाएँ।",
    pubchem_err_rate_limited: "यौगिक खोज बहुत अधिक हो गईं। थोड़ी देर बाद फिर कोशिश करें।",
    pubchem_err_invalid: "यह यौगिक चयन मान्य नहीं है। संदर्भ हटाकर फिर चुनें।",
  },
};

export function getPubChemChatUi(locale: Locale): PubChemChatUi {
  return PUBCHEM_CHAT_UI[locale] ?? PUBCHEM_CHAT_UI.en;
}
