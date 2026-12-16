import java.util.*;

class Solution {
    public String solve(Event[] events) {
        LinkedHashMap<String, Integer> refs = new LinkedHashMap<>();
        Set<String> ever = new HashSet<>();
        List<String> destroyed = new ArrayList<>();
        int errors = 0;
        for (Event e : events) {
            Integer r = refs.get(e.name);
            if (e.act.equals("new")) {
                if (ever.contains(e.name)) errors++;
                else { ever.add(e.name); refs.put(e.name, 1); }
            } else if (r == null) errors++;
            else if (e.act.equals("share")) refs.put(e.name, r + 1);
            else if (r == 1) { refs.remove(e.name); destroyed.add(e.name); }
            else refs.put(e.name, r - 1);
        }
        return "destroyed: " + (destroyed.isEmpty() ? "none" : String.join(", ", destroyed)) + "; leaked: " + (refs.isEmpty() ? "none" : String.join(", ", refs.keySet())) + "; errors: " + errors;
    }
}
