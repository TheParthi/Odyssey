import java.util.*;

class Solution {
    public int solve(int N) {
        String s = String.valueOf(N);
        StringBuilder text = new StringBuilder();
        for (int k = s.length() - 1; k >= 0; k--) text.append(s.charAt(k));
        return (int) Long.parseLong(text.toString());
    }
}
