import java.util.*;

class Solution {
    public int solve(String s) {
        int total = 0;
        boolean odd = false;
        List<Character> seen = new ArrayList<>();
        for (char ch : s.toCharArray()) {
            if (seen.contains(ch)) continue;
            seen.add(ch);
            int times = 0;
            for (char other : s.toCharArray()) {
                if (other == ch) times++;
            }
            total += times - times % 2;
            if (times % 2 == 1) odd = true;
        }
        if (odd) total++;
        return total;
    }
}
