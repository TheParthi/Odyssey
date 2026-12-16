import java.util.*;

class Solution {
    public boolean solve(String[] dict) {
        for (int a = 0; a < dict.length; a++) {
            for (int b = a + 1; b < dict.length; b++) {
                int diff = 0;
                for (int j = 0; j < dict[a].length(); j++) {
                    if (dict[a].charAt(j) != dict[b].charAt(j)) {
                        diff++;
                    }
                }
                if (diff == 1) {
                    return true;
                }
            }
        }
        return false;
    }
}
