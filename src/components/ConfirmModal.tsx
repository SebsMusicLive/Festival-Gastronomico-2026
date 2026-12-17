import { Trash2, Check } from 'lucide-react';

interface ConfirmModalProps {
    isOpen: boolean;
    title: string;
    description: string;
    confirmText?: string;
    cancelText?: string;
    variant?: 'danger' | 'success';
    loading?: boolean;
    darkMode: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export function ConfirmModal({
    isOpen,
    title,
    description,
    confirmText = 'Confirmar',
    cancelText = 'Cancelar',
    variant = 'danger',
    loading = false,
    darkMode,
    onConfirm,
    onCancel,
}: ConfirmModalProps) {
    if (!isOpen) return null;

    const isSuccess = variant === 'success';

    return (
        <div
            className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => !loading && onCancel()}
        >
            <div
                className={`w-full max-w-sm rounded-3xl border p-6 shadow-2xl text-center transition-colors ${darkMode
                        ? 'bg-slate-900 border-slate-700 text-slate-100'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                onClick={(e) => e.stopPropagation()}
            >
                <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4 ${isSuccess
                            ? 'bg-verde-hoja/15 text-verde-hoja'
                            : 'bg-red-500/15 text-red-500'
                        }`}
                >
                    {isSuccess ? <Check className="w-6 h-6" /> : <Trash2 className="w-6 h-6" />}
                </div>

                <h3 className={`text-[19px] font-extrabold ${darkMode ? 'text-white' : 'text-azul-patio'}`}>
                    {title}
                </h3>
                <p className={`text-[14px] mt-2 leading-relaxed ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    {description}
                </p>

                <div className="flex items-center gap-3 mt-6">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                        className={`flex-1 py-2.5 px-4 rounded-full border-2 font-bold text-[14px] transition cursor-pointer disabled:opacity-50 ${darkMode
                                ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                                : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                    >
                        {cancelText}
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                        className={`flex-1 py-2.5 px-4 rounded-full disabled:opacity-50 text-white font-bold text-[14px] shadow-md transition cursor-pointer ${isSuccess
                                ? 'bg-verde-hoja hover:bg-verde-oscuro shadow-verde-hoja/20'
                                : 'bg-red-600 hover:bg-red-700 shadow-red-600/20'
                            }`}
                    >
                        {loading ? 'Procesando...' : confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}