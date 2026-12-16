import java.util.*;

class Solution {
    public int solve(String[] tasks, int n) {
        LinkedHashMap<String, Integer> count = new LinkedHashMap<>();
        Map<String, Integer> ready = new HashMap<>();
        for (String c : tasks) count.merge(c, 1, Integer::sum);
        int left = tasks.length, time = 0;
        while (left > 0) {
            String pick = null;
            for (Map.Entry<String, Integer> e : count.entrySet()) {
                String c = e.getKey();
                if (e.getValue() > 0 && ready.getOrDefault(c, 0) <= time) {
                    if (pick == null || e.getValue() > count.get(pick)) pick = c;
                }
            }
            if (pick != null) {
                count.put(pick, count.get(pick) - 1);
                ready.put(pick, time + n + 1);
                left--;
            }
            time++;
        }
        return time;
    }
}
