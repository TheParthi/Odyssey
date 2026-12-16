import java.util.*;

class Solution {
    public int solve(String[] words) {
        int best = 0, n = words.length;
        for (int i = 0; i < n; i++)
            for (int j = i + 1; j < n; j++)
                if (!words[i].equals(words[j]) && j - i + 1 > best) best = j - i + 1;
        return best;
    }
}
