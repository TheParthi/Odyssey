import java.util.*;

class Solution {
    public boolean solve(String s) {
        int twos = 0, i = 0;
        while (i < s.length()) {
            int j = i;
            while (j < s.length() && s.charAt(j) == s.charAt(i)) j++;
            int len = j - i;
            if (len % 3 == 1) return false;
            if (len % 3 == 2) twos++;
            if (twos > 1) return false;
            i = j;
        }
        return twos == 1;
    }
}
