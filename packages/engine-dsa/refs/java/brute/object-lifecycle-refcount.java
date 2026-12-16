import java.util.*;

class Solution {
    static class Rec { String name; int refs; boolean alive; Rec(String n) { name = n; refs = 1; alive = true; } }
    public String solve(Event[] events) {
        List<Rec> objects = new ArrayList<>();
        List<String> destroyed = new ArrayList<>();
        int errors = 0;
        for (Event e : events) {
            Rec obj = null;
            for (Rec o : objects) if (o.name.equals(e.name)) { obj = o; break; }
            if (e.act.equals("new")) {
                if (obj != null) { errors++; continue; }
                objects.add(new Rec(e.name));
                continue;
            }
            if (obj == null || !obj.alive) { errors++; continue; }
            obj.refs += e.act.equals("share") ? 1 : -1;
            if (obj.refs == 0) { obj.alive = false; destroyed.add(e.name); }
        }
        List<String> leaked = new ArrayList<>();
        for (Rec o : objects) if (o.alive) leaked.add(o.name);
        String d = String.join(", ", destroyed), l = String.join(", ", leaked);
        return "destroyed: " + (d.isEmpty() ? "none" : d) + "; leaked: " + (l.isEmpty() ? "none" : l) + "; errors: " + errors;
    }
}
