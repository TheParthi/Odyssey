import java.util.*;

class Solution {
    public int solve(int N) {
        String text = String.valueOf(N);
        int sum = 0;
        for (int i = 0; i < text.length(); i++) {
            char ch = text.charAt(i);
            if (ch >= '0' && ch <= '9') sum += ch - '0';
        }
        return sum;
    }
}
