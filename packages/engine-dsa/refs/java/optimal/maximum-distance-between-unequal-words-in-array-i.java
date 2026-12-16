import java.util.*;

class Solution {
    public int solve(String[] words) {
        int n = words.length, fromLeft = 0, fromRight = 0;
        for (int j = n - 1; j > 0; j--) if (!words[j].equals(words[0])) { fromLeft = j + 1; break; }
        for (int i = 0; i < n - 1; i++) if (!words[i].equals(words[n - 1])) { fromRight = n - i; break; }
        return Math.max(fromLeft, fromRight);
    }
}
