import java.util.*;

class Solution {
    public String solve(String time) {
        TreeSet<Character> set = new TreeSet<>();
        for (char ch : time.toCharArray()) if (ch != ':') set.add(ch);
        int start = Integer.parseInt(time.substring(0, 2)) * 60 + Integer.parseInt(time.substring(3));
        String best = time;
        int bestGap = 1440;
        for (char a : set) for (char b : set) for (char c : set) for (char d : set) {
            int h = (a - '0') * 10 + (b - '0'), m = (c - '0') * 10 + (d - '0');
            if (h >= 24 || m >= 60) continue;
            int gap = (h * 60 + m - start + 1440) % 1440;
            if (gap > 0 && gap < bestGap) { bestGap = gap; best = "" + a + b + ":" + c + d; }
        }
        return best;
    }
}
