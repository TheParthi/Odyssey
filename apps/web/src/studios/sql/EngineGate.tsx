import { ENGINE_SIZE, estimateSeconds, formatMiB, type NetworkReading, type PostureDecision } from '@odyssey/engine-sql';
import { Button } from '@odyssey/ui';
import './EngineGate.css';

/**
 * The opt-in panel.
 *
 * Its whole job is to let the learner decide with the real numbers in front of them. Every
 * figure below is either measured or marked as an estimate, and the two are visually
 * distinct — a rough estimate presented as a measurement is the failure mode this panel
 * exists to avoid.
 */
export function EngineGate({
  posture,
  reading,
  onAccept,
  onDecline,
}: {
  posture: PostureDecision;
  reading: NetworkReading;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const seconds = estimateSeconds(reading, ENGINE_SIZE.brotliBytes);

  return (
    <section className="gate" aria-labelledby="gate-h">
      <h3 className="gate__h" id="gate-h">
        Running a query means downloading a database first.
      </h3>

      <p className="gate__why">
        Odyssey does not send your SQL to a server. It runs a real PostgreSQL inside this page,
        which is how it can show you the engine&rsquo;s own execution plan instead of a drawing
        of one. That engine has to be downloaded once.
      </p>

      <dl className="gate__facts">
        <div className="gate__fact">
          <dt>Download</dt>
          <dd>
            <strong>{formatMiB(ENGINE_SIZE.brotliBytes)}</strong> compressed
            <span className="gate__tag" data-kind="measured">
              measured
            </span>
            <span className="gate__note">
              {formatMiB(ENGINE_SIZE.gzipBytes)} if your connection negotiates gzip instead of
              brotli. Measured from the engine&rsquo;s own files on {ENGINE_SIZE.measuredOn}.
            </span>
          </dd>
        </div>

        <div className="gate__fact">
          <dt>Startup, after the download</dt>
          <dd>
            <strong>about 2&ndash;4 seconds</strong>
            <span className="gate__tag" data-kind="measured">
              measured elsewhere
            </span>
            <span className="gate__note">
              2.3&ndash;3.8 s on a developer laptop in research. Your machine has not been
              measured, and a slower one will take longer.
            </span>
          </dd>
        </div>

        <div className="gate__fact">
          <dt>How long the download takes</dt>
          <dd>
            {seconds === null ? (
              <>
                <strong>Not known</strong>
                <span className="gate__tag" data-kind="unknown">
                  no estimate
                </span>
                <span className="gate__note">
                  This browser does not report a connection speed, so Odyssey will not put a
                  number here. You will see the bytes arrive as they arrive.
                </span>
              </>
            ) : (
              <>
                <strong>
                  roughly {seconds < 60 ? `${Math.round(seconds)} seconds` : `${Math.round(seconds / 60)} minutes`}
                </strong>
                <span className="gate__tag" data-kind="estimate">
                  estimate
                </span>
                <span className="gate__note">
                  From the {reading.downlinkMbps?.toFixed(1)} Mbps your browser reports, which is
                  a rounded average of recent activity. Research measured a 3G download take
                  96 seconds against an 80-second expectation, so treat this as a loose guide.
                </span>
              </>
            )}
          </dd>
        </div>

        <div className="gate__fact">
          <dt>Stored afterwards</dt>
          <dd>
            <strong>Nothing</strong>
            <span className="gate__tag" data-kind="measured">
              by design
            </span>
            <span className="gate__note">
              The database is rebuilt in memory each time. Your browser may cache the download
              itself, which is outside Odyssey&rsquo;s control.
            </span>
          </dd>
        </div>
      </dl>

      <p className="gate__because" data-confidence={posture.confidence}>
        {posture.because}
      </p>

      <div className="gate__actions">
        <Button variant="primary" onClick={onAccept}>
          Download the engine and run
        </Button>
        <Button variant="quiet" onClick={onDecline}>
          Keep reading without it
        </Button>
      </div>

      <p className="gate__after">
        You will only be asked once. Every lesson can be read in full without this.
      </p>
    </section>
  );
}
