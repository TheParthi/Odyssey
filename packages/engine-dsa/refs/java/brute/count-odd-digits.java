import java.util.*;

class Solution {
    public int solve(int n) {
        int odd = 0;
        for (char ch : String.valueOf(n).toCharArray())
            if (Character.isDigit(ch) && (ch - '0') % 2 == 1) odd++;
        return odd;
    }
}
