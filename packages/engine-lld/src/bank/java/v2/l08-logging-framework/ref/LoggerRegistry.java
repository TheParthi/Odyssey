import java.util.HashMap;
import java.util.Map;

public class LoggerRegistry {
  private final Map<String, Logger> loggers = new HashMap<>();
  private final Map<String, Appender> appenderNames = new HashMap<>();

  LoggerRegistry() {
    loggers.put("", new Logger("", null));
  }

  public Logger get(String name) {
    Logger existing = loggers.get(name);
    if (existing != null) return existing;
    for (String part : name.split("\\.", -1)) if (part.isEmpty()) throw new IllegalArgumentException("Invalid logger name \"" + name + "\"");
    int cut = name.lastIndexOf('.');
    Logger logger = new Logger(name, get(cut == -1 ? "" : name.substring(0, cut)));
    loggers.put(name, logger);
    return logger;
  }

  public void addAppender(String logger, Appender appender) {
    if (appenderNames.containsKey(appender.name())) throw new IllegalArgumentException("Appender " + appender.name() + " already exists");
    appenderNames.put(appender.name(), appender);
    get(logger).addAppender(appender);
  }

  public Appender appender(String name) {
    Appender found = appenderNames.get(name);
    if (found == null) throw new IllegalArgumentException("Unknown appender " + name);
    return found;
  }
}
