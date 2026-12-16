import java.util.*;

class Solution {
    public int solve(String[] tasks, int n) {
        Map<String, Integer> count = new HashMap<>();
        for (String c : tasks) count.merge(c, 1, Integer::sum);
        int most = 0;
        for (int v : count.values()) most = Math.max(most, v);
        int tied = 0;
        for (int v : count.values()) if (v == most) tied++;
        int frame = (most - 1) * (n + 1) + tied;
        return Math.max(tasks.length, frame);
    }
}
