import java.util.*;

class Solution {
    public String[] solve(String start, String end, int step) {
        java.time.LocalDate t = java.time.LocalDate.parse(start);
        java.time.LocalDate last = java.time.LocalDate.parse(end);
        List<String> out = new ArrayList<>();
        while (!t.isAfter(last)) {
            out.add(t.toString());
            t = t.plusDays(step);
        }
        return out.toArray(new String[0]);
    }
}
