import java.util.*;

class Solution {
    public String solve(String word, int numFriends) {
        if (numFriends == 1) return word;
        int n = word.length();
        int i = 0, j = 1, k = 0;
        while (j + k < n) {
            char a = word.charAt(i + k), b = word.charAt(j + k);
            if (a == b) k++;
            else if (a < b) { i = i + k + 1; k = 0; if (i >= j) j = i + 1; }
            else { j = j + k + 1; k = 0; }
        }
        return word.substring(i, Math.min(n, i + n - numFriends + 1));
    }
}
