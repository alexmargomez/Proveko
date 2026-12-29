import React from 'react';
import type { Carrier, Driver, HeavyVehicle } from '../../domain/models';

export interface FlotaTablesViewProps {
  readonly vehicles: readonly HeavyVehicle[];
  readonly drivers: readonly Driver[];
  readonly carriers: readonly Carrier[];
}

export const FlotaTablesView: React.FC<FlotaTablesViewProps> = ({
  vehicles,
  drivers,
  carriers,
}) => (
  <div className="pk-stack">
    <div className="pk-grid-2">
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">🚛 Flota Pesada ({vehicles.length})</div>
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Placa</th>
                  <th>Vehículo / Ejes</th>
                  <th className="pk-num">Tara Ref.</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v.id}>
                    <td>{v.code}</td>
                    <td style={{ fontWeight: 800 }}>{v.plate}</td>
                    <td>
                      <div>{v.brand}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{v.axleConfig}</div>
                    </td>
                    <td className="pk-num">{v.referenceTareKg.toLocaleString('es-CO')} kg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">🪪 Conductores Registrados ({drivers.length})</div>
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Conductor</th>
                  <th>Cédula</th>
                  <th>Lic.</th>
                </tr>
              </thead>
              <tbody>
                {drivers.map((d) => (
                  <tr key={d.id}>
                    <td>{d.code}</td>
                    <td style={{ fontWeight: 700 }}>{d.name}</td>
                    <td>{d.docNumber}</td>
                    <td>{d.licenseCategory}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">🏢 Empresas Transportadoras ({carriers.length})</div>
      </div>
      <div className="pk-card-body">
        <div className="pk-table-wrap">
          <table className="pk-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Transportadora</th>
                <th>NIT</th>
                <th>Ciudad</th>
                <th>Teléfono</th>
              </tr>
            </thead>
            <tbody>
              {carriers.map((c) => (
                <tr key={c.id}>
                  <td>{c.code}</td>
                  <td style={{ fontWeight: 700 }}>{c.name}</td>
                  <td>{c.nit}</td>
                  <td>{c.city}</td>
                  <td>{c.phone || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
);
