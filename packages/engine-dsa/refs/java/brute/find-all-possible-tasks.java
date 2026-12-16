import java.util.*;

class Solution {
    public String[] solve(String[] tasks, String[][] resources, String[] available) {
        Set<String> have = new HashSet<>(Arrays.asList(available));
        List<String> done = new ArrayList<>();
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int i = 0; i < tasks.length; i++) {
                if (have.contains(tasks[i])) continue;
                boolean ready = true;
                for (String r : resources[i]) {
                    if (!have.contains(r)) { ready = false; break; }
                }
                if (ready) {
                    have.add(tasks[i]);
                    done.add(tasks[i]);
                    changed = true;
                }
            }
        }
        return done.toArray(new String[0]);
    }
}
