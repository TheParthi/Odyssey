import java.util.*;

class Solution {
    public String solve(String[] words) {
        List<String> list = Arrays.asList(words);
        String best = "";
        for (String w : words) {
            boolean ok = true;
            for (int len = 1; len < w.length() && ok; len++) ok = list.contains(w.substring(0, len));
            if (!ok) continue;
            if (w.length() > best.length() || (w.length() == best.length() && w.compareTo(best) < 0)) best = w;
        }
        return best.isEmpty() ? "None" : best;
    }
}
