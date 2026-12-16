import java.util.*;

class Solution {
    public boolean solve(int status) {
        String[] names = {"Placed", "Packed", "Shipped", "Delivered", "Cancelled"};
        String name = names[status];
        if (name.equals("Placed")) return true;
        if (name.equals("Packed")) return true;
        return false;
    }
}
