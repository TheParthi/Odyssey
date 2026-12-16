import java.util.*;

class Solution {
    public int solve(String keyboard, String word) {
        int at = 0;
        int total = 0;
        for (int i = 0; i < word.length(); i++) {
            int pos = 0;
            while (keyboard.charAt(pos) != word.charAt(i)) {
                pos++;
            }
            total += Math.abs(pos - at);
            at = pos;
        }
        return total;
    }
}
