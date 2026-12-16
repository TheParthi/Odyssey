import java.util.*;

class Solution {
    public String[] solve(String word) {
        int n = word.length();
        List<String> res = new ArrayList<>();
        for (int mask = 0; mask < (1 << n); mask++) {
            StringBuilder s = new StringBuilder();
            int run = 0;
            for (int j = 0; j < n; j++) {
                if (((mask >> j) & 1) != 0) run++;
                else { if (run > 0) s.append(run); s.append(word.charAt(j)); run = 0; }
            }
            if (run > 0) s.append(run);
            res.add(s.toString());
        }
        Collections.sort(res);
        return res.toArray(new String[0]);
    }
}
