import java.util.*;

class Solution {
    public String solve(int num) {
        return Long.toBinaryString((long) num + 1).substring(1);
    }
}
