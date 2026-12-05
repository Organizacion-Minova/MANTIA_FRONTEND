import { XMarkIcon } from "@heroicons/react/24/solid";
import "../../../styles/Form/form.css";
import Skeleton from "./Skeleton";

const GROUPS = [0, 1, 2, 3];
const PERMISSIONS = [0, 1, 2, 3];

export default function SkeletonForm({
  onCancel,
  label = "Cargando formulario",
}) {
  return (
    <div className="form-modal-overlay">
      <div
        className="form-container skeleton-form"
        role="status"
        aria-label={label}
        aria-busy="true"
      >
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="form-cancel-btn"
            title="Cancelar"
          >
            <span className="sr-only">Cancelar</span>
            <XMarkIcon className="form-cancel-icon" aria-hidden="true" />
          </button>
        )}

        <div className="form-body-wrapper" aria-hidden="true">
          <div className="form-header-section skeleton-form__content">
            <Skeleton className="skeleton-form__title" />
            <Skeleton className="skeleton-form__description" />

            <div className="skeleton-form__field">
              <Skeleton className="skeleton-form__label" />
              <Skeleton className="skeleton-form__input" />
            </div>

            <div className="skeleton-form__field">
              <Skeleton className="skeleton-form__section-label" />
              <Skeleton className="skeleton-form__details" />
            </div>

            <div className="skeleton-form__groups">
              {GROUPS.map((group) => (
                <section className="skeleton-form__group" key={group}>
                  <Skeleton className="skeleton-form__group-title" />
                  <div className="skeleton-form__permissions">
                    {PERMISSIONS.map((permission) => (
                      <div className="skeleton-form__permission" key={permission}>
                        <Skeleton className="skeleton-form__permission-label" />
                        <Skeleton className="skeleton-form__switch" />
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>

        <div className="form-actions skeleton-form__actions" aria-hidden="true">
          <Skeleton className="skeleton-form__button" />
        </div>
      </div>
    </div>
  );
}
