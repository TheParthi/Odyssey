import java.util.*;

class Solution {
    public String solve(int light) {
        if (light == 0) {
            return "Red";
        } else if (light == 1) {
            return "Yellow";
        }
        return "Green";
    }
}
