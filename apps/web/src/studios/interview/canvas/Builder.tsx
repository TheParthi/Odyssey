import { DEFAULT_AVAILABILITY, DEFAULT_COST, type Component, type ComponentKind, type Design, type ValidationProblem } from '@odyssey/engine-sysdesign';
import { Button, Select } from '@odyssey/ui';
import { useState } from 'react';
import { addComponent, addLink, availabilityOf, changeKind, costOf, KIND_LABEL, KINDS, labelOf, removeComponent, removeLink, setEntry, updateComponent, updateLink } from './edit.js';
import { CheckField, Messages, NumField, TextField } from './fields.js';

/**
 * The design builder: a list of components and a list of links, each field editable from the
 * keyboard, with the engine's validation messages beside the field they name. Drag is not
 * offered; the diagram is drawn from this list.
 */

/** Fields a component card shows; a problem about any other field is shown at the top of the card. */
const CARD_FIELDS: ReadonlySet<string> = new Set(['id', 'kind', 'replicas', 'serviceMs', 'hitRate', 'availability', 'costPerReplica', 'readReplicas', 'readShare', 'maxBacklog']);

const kindOptions = KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }));
const NUM = new Intl.NumberFormat('en', { maximumFractionDigits: 4 });

export function Builder({ design, problems, onChange }: { design: Design; problems: ReadonlyArray<ValidationProblem>; onChange: (d: Design) => void }) {
  const forComponent = (id: string) => problems.filter((p) => p.component === id && p.link === undefined);
  const forLink = (i: number) => problems.filter((p) => p.link === i);
  const general = problems.filter((p) => p.component === undefined && p.link === undefined);
  const entryOptions = [
    ...(design.components.some((c) => c.id === design.entry) ? [] : [{ value: '', label: 'None chosen' }]),
    ...design.components.map((c) => ({ value: c.id, label: c.label === '' ? c.id : c.label })),
  ];

  return (
    <div className="sdc-builder">
      <div className="sdc-builder__entry">
        <Select label="Requests enter at" value={design.components.some((c) => c.id === design.entry) ? design.entry : ''} options={entryOptions} onChange={(id) => onChange(setEntry(design, id))} />
        <Messages id="sdc-general-msg" problems={general} />
      </div>

      <h6 className="sdc-h6">Components ({design.components.length})</h6>
      <ol className="sdc-cards">
        {design.components.map((c) => (
          <ComponentCard key={c.id} design={design} c={c} problems={forComponent(c.id)} onChange={onChange} />
        ))}
      </ol>
      <AddComponent design={design} onChange={onChange} />

      <h6 className="sdc-h6">Links ({design.links.length})</h6>
      {design.links.length === 0 ? (
        <p className="sdc-note">No links yet. A link sends a share of the requests reaching one component on to another; add one below.</p>
      ) : (
        <ol className="sdc-links">
          {design.links.map((l, i) => {
            const fromQueue = design.components.find((c) => c.id === l.from)?.kind === 'queue';
            return (
              <li key={`${l.from}>${l.to}>${String(i)}`} className="sdc-link">
                <p className="sdc-link__route">
                  <span>{labelOf(design, l.from)}</span> <span aria-hidden="true">→</span>
                  <span className="u-visually-hidden"> to </span> <span>{labelOf(design, l.to)}</span>
                </p>
                <div className="sdc-link__fields">
                  <NumField
                    name={`share-${l.from}-${l.to}`}
                    label="Share that continues (0 to 1)"
                    value={l.share ?? 1}
                    problems={forLink(i).filter((p) => p.field.endsWith('.share'))}
                    onChange={(n) => onChange(updateLink(design, i, { share: n }))}
                  />
                  {(fromQueue || l.async === true) && (
                    <CheckField
                      label="Asynchronous hand-off"
                      checked={l.async === true}
                      hint="The request ends at the queue; the consumer's work counts as load and backlog, not as request latency."
                      onChange={(b) => onChange(updateLink(design, i, { async: b }))}
                    />
                  )}
                  <Button variant="quiet" onClick={() => onChange(removeLink(design, i))} aria-label={`Remove the link ${labelOf(design, l.from)} to ${labelOf(design, l.to)}`}>
                    Remove link
                  </Button>
                </div>
                <Messages id={`sdc-link-${String(i)}-msg`} problems={forLink(i).filter((p) => !p.field.endsWith('.share'))} />
              </li>
            );
          })}
        </ol>
      )}
      <AddLink design={design} onChange={onChange} />
    </div>
  );
}

function ComponentCard({ design, c, problems, onChange }: { design: Design; c: Component; problems: ReadonlyArray<ValidationProblem>; onChange: (d: Design) => void }) {
  const of = (field: string) => problems.filter((p) => p.field === field);
  const set = (patch: Parameters<typeof updateComponent>[2]) => onChange(updateComponent(design, c.id, patch));
  const name = c.label === '' ? c.id : c.label;
  const [idText, setIdText] = useState(c.id);
  return (
    <li className="sdc-card" data-kind={c.kind} data-component={c.id} aria-label={name}>
      <div className="sdc-card__head">
        <TextField label="Name" value={c.label} wide name={`label-${c.id}`} onChange={(s) => set({ label: s })} />
        <Button variant="quiet" onClick={() => onChange(removeComponent(design, c.id))} aria-label={`Remove ${name}`}>
          Remove
        </Button>
      </div>
      <Messages id={`sdc-card-${c.id}-msg`} problems={problems.filter((p) => !CARD_FIELDS.has(p.field))} />
      <div className="sdc-card__fields">
        <Select label="Kind" value={c.kind} options={kindOptions} onChange={(k: ComponentKind) => onChange(changeKind(design, c.id, k))} />
        <TextField
          label="Id (links use it)"
          value={idText}
          name={`id-${c.id}`}
          problems={of('id')}
          onChange={setIdText}
          onCommit={() => {
            // Applied when the learner leaves the field, and only when no other component has it,
            // so links never point at nothing and the card is not rebuilt under the cursor.
            const t = idText.trim();
            if (t !== c.id && t !== '' && !design.components.some((x) => x.id === t)) set({ id: t });
          }}
          hint={
            idText.trim() === c.id
              ? undefined
              : idText.trim() === '' || design.components.some((x) => x.id === idText.trim() && x !== c)
                ? `Not applied: "${idText.trim()}" is empty or already used, so the id stays "${c.id}".`
                : 'Applied when you leave this field or press Enter; links follow the new id.'
          }
        />
        <NumField name={`replicas-${c.id}`} label="Replicas" value={c.replicas} problems={of('replicas')} onChange={(n) => set({ replicas: n })} />
        <NumField name={`ms-${c.id}`} label="Work per request (ms)" value={c.serviceMs} problems={of('serviceMs')} onChange={(n) => set({ serviceMs: n })} />
        {(c.kind === 'cache' || c.hitRate !== undefined) && (
          <NumField
            name={`hit-${c.id}`}
            label="Hit rate (0 to 1)"
            value={c.hitRate ?? 0}
            problems={of('hitRate')}
            onChange={(n) => set({ hitRate: n })}
            hint="The model sends requests on from a cache by its links' shares, not by this number: keep the share of the link to the store behind it near 1 − hit rate."
          />
        )}
        {c.kind === 'database' && (
          <>
            <NumField name={`rr-${c.id}`} label="Read replicas" value={c.readReplicas ?? 0} problems={of('readReplicas')} onChange={(n) => set({ readReplicas: n })} />
            <NumField name={`rs-${c.id}`} label="Read share (0 to 1)" value={c.readShare ?? 0} problems={of('readShare')} onChange={(n) => set({ readShare: n })} hint="Fraction of its requests that are reads; writes go to the primary replicas only." />
          </>
        )}
        {c.kind === 'queue' && (
          <NumField
            name={`backlog-${c.id}`}
            label="Max backlog (messages)"
            value={c.maxBacklog ?? Number.NaN}
            problems={of('maxBacklog')}
            onChange={(n) => set({ maxBacklog: n })}
            hint={c.maxBacklog === undefined ? 'Not set: the model treats the queue as never filling.' : undefined}
          />
        )}
        <NumField
          name={`avail-${c.id}`}
          label="Availability per instance"
          value={availabilityOf(c)}
          problems={of('availability')}
          onChange={(n) => set({ availability: n })}
          hint={c.availability === undefined ? `Odyssey's illustrative default for a ${c.kind}.` : `Your value; the default for a ${c.kind} is ${NUM.format(DEFAULT_AVAILABILITY[c.kind])}.`}
        />
        <NumField
          name={`cost-${c.id}`}
          label="Cost per instance a month (units)"
          value={costOf(c)}
          problems={of('costPerReplica')}
          onChange={(n) => set({ costPerReplica: n })}
          hint={c.costPerReplica === undefined ? `Odyssey's illustrative default for a ${c.kind}, not a provider's price.` : `Your value; the default for a ${c.kind} is ${NUM.format(DEFAULT_COST[c.kind])}.`}
        />
      </div>
    </li>
  );
}

function AddComponent({ design, onChange }: { design: Design; onChange: (d: Design) => void }) {
  const [kind, setKind] = useState<ComponentKind>('service');
  const [label, setLabel] = useState('');
  const [from, setFrom] = useState<string>(design.entry);
  const fromValue = design.components.some((c) => c.id === from) ? from : '';
  const options = [{ value: '', label: 'Nothing yet (add a link later)' }, ...design.components.map((c) => ({ value: c.id, label: c.label === '' ? c.id : c.label }))];
  return (
    <fieldset className="sdc-add">
      <legend className="sdc-add__legend">Add a component</legend>
      <Select label="Kind" value={kind} options={kindOptions} onChange={setKind} />
      <TextField label="Name" value={label} onChange={setLabel} name="new-label" />
      <Select label="Called by" value={fromValue} options={options} onChange={setFrom} />
      <div className="sdc-add__go">
        <Button
          variant="primary"
          onClick={() => {
            const r = addComponent(design, fromValue === '' ? { kind, label } : { kind, label, from: fromValue });
            onChange(r.design);
            setLabel('');
            setFrom(r.id);
          }}
        >
          Add component
        </Button>
      </div>
      <p className="sdc-field__hint sdc-add__hint">A new component starts with 1 replica and a placeholder work time for its kind. They are starting values to change, not recommendations.</p>
    </fieldset>
  );
}

function AddLink({ design, onChange }: { design: Design; onChange: (d: Design) => void }) {
  const ids = design.components.map((c) => c.id);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [share, setShare] = useState(1);
  const [isAsync, setAsync] = useState(false);
  const f = ids.includes(from) ? from : '';
  const t = ids.includes(to) ? to : '';
  const fromQueue = design.components.find((c) => c.id === f)?.kind === 'queue';
  const options = [{ value: '', label: 'Choose…' }, ...design.components.map((c) => ({ value: c.id, label: c.label === '' ? c.id : c.label }))];
  const ready = f !== '' && t !== '' && Number.isFinite(share);
  return (
    <fieldset className="sdc-add">
      <legend className="sdc-add__legend">Add a link</legend>
      <Select label="From" value={f} options={options} onChange={setFrom} />
      <Select label="To" value={t} options={options} onChange={setTo} />
      <NumField name="new-share" label="Share that continues (0 to 1)" value={share} onChange={setShare} />
      {fromQueue && <CheckField label="Asynchronous hand-off" checked={isAsync} onChange={setAsync} />}
      <div className="sdc-add__go">
        <Button
          variant="primary"
          disabled={!ready}
          onClick={() => {
            onChange(addLink(design, { from: f, to: t, share, async: fromQueue && isAsync }));
            setTo('');
          }}
        >
          Add link
        </Button>
      </div>
      {!ready && <p className="sdc-field__hint sdc-add__hint">Choose where the link starts and ends, and give a share as a number.</p>}
    </fieldset>
  );
}
