import java.util.*;

class Solution {
    public int solve(String c) {
        int code = 32;
        while (!String.valueOf((char) code).equals(c)) code++;
        return code;
    }
}
