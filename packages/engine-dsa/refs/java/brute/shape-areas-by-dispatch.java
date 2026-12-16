import java.util.*;

class Solution {
    public String solve(Shape[] shapes) {
        List<String> lines = new ArrayList<>();
        double total = 0;
        for (Shape s : shapes) {
            double area;
            if (s.kind.equals("circle")) area = Math.PI * s.dims[0] * s.dims[0];
            else if (s.kind.equals("rectangle")) area = (double) s.dims[0] * s.dims[1];
            else area = (double) s.dims[0] * s.dims[0];
            lines.add(s.kind + " " + String.format(Locale.ROOT, "%.2f", area));
            total += area;
        }
        lines.add("total " + String.format(Locale.ROOT, "%.2f", total));
        return String.join("\n", lines);
    }
}
