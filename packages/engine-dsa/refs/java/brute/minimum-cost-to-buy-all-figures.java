import java.util.*;

class Solution {
    public int solve(String s) {
        int n = s.length();
        List<Integer> days = new ArrayList<>();
        for (int d = 1; d <= n; d++) if (s.charAt(d - 1) == '1') days.add(d);
        long total = (long) n * (n + 1) / 2;
        long best = total;
        for (int k = 1; k <= days.size(); k++) {
            List<Integer> chosen = days.subList(days.size() - k, days.size());
            boolean ok = true;
            long saved = 0;
            for (int j = 0; j < k; j++) {
                if (chosen.get(j) - (j + 1) < j + 1) ok = false;
                saved += chosen.get(j);
            }
            if (ok) best = Math.min(best, total - saved);
        }
        return (int) best;
    }
}
