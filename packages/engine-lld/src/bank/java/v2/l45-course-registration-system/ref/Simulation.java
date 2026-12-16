import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    Registrar r = new Registrar();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "course":
          out.add(r.addCourse(o.str("code"), o.num("credits"), o.isWhole("credits"), o.strings("prereqs")));
          break;
        case "section": {
          List<TimeSlot> slots = new ArrayList<>();
          slots.add(new TimeSlot(o.str("day"), o.num("start"), o.isWhole("start"), o.num("end"), o.isWhole("end")));
          if (o.has("also")) {
            Op a = o.obj("also");
            slots.add(new TimeSlot(a.str("day"), a.num("start"), a.isWhole("start"), a.num("end"), a.isWhole("end")));
          }
          out.add(r.addSection(o.str("id"), o.str("course"), o.num("capacity"), o.isWhole("capacity"), slots));
          break;
        }
        case "student":
          out.add(r.addStudent(o.str("name"), o.strings("completed"), o.num("maxCredits")));
          break;
        case "open":
          out.add(r.setOpen(true));
          break;
        case "close":
          out.add(r.setOpen(false));
          break;
        case "enroll":
          out.add(r.enroll(o.str("student"), o.str("section")));
          break;
        case "drop":
          out.add(r.drop(o.str("student"), o.str("section")));
          break;
        case "roster":
          out.add(r.roster(o.str("section")));
          break;
        case "schedule":
          out.add(r.schedule(o.str("student")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
