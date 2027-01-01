// Optional native virtual-work check. Dimensions in mm, line load in N/mm.
#include <algorithm>
#include <cmath>
#ifdef _WIN32
#define EXPORT __declspec(dllexport)
#else
#define EXPORT
#endif
extern "C" EXPORT double midspan(double face, double diameter, double journal,
                                 double stub, double load) {
    const double pi = std::acos(-1.);
    auto weight = [pi](double d){ return pi*d*d/4 * 7.85e-6 * 9.81; };
    const double q1=weight(journal), q2=weight(diameter)+load;
    const double reaction=stub*q1+face*q2/2;
    auto segment = [&](double lo,double hi,double d){
        auto f=[&](double x){
            const double a=std::max(0.,x-stub);
            return (reaction*x-q1*x*x/2-(q2-q1)*a*a/2)*x/(200000*pi*std::pow(d,4)/64);
        };
        return (hi-lo)*(f(lo)+4*f((lo+hi)/2)+f(hi))/6;
    };
    return segment(0,stub,journal)+segment(stub,stub+face/2,diameter);
}
