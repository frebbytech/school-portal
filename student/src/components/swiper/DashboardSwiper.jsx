import { Swiper, SwiperSlide } from "swiper/react";
import React from "react";
import {
  Navigation,
  Pagination,
  Autoplay,
  A11y,
  Scrollbar,
  EffectFade,
} from "swiper/modules";
import { getAllEvents } from "@/api/eventAPI";
import { useQuery } from "@tanstack/react-query";

import DashboardSwiperContent from "./DashboardSwiperContent";

// Styles must use direct files imports
import "swiper/css/bundle";
import "swiper/css"; // core Swiper
import "swiper/css/navigation";
import "swiper/css/scrollbar";
import "swiper/css/pagination";
import { useAuth } from "@/context/AuthProvider";

function DashboardSwiper() {
  const { school_info, user } = useAuth();

  const events = useQuery({
    queryKey: ["events"],
    queryFn: () => getAllEvents(),
    enabled: !!user?.id,
  });
  // a failed or still-loading list shows the welcome slide only
  const eventList = Array.isArray(events.data) ? events.data : [];

  return (
    <Swiper
      className="swiper"
      effect="fade"
      modules={[Autoplay, Pagination, Navigation, A11y, Scrollbar, EffectFade]}
      speed={2000}
      spaceBetween={30}
      centeredSlides={true}
      loop={eventList.length > 0}
      autoplay={{
        delay: 5000,
        // disableOnInteraction: false,
      }}
      pagination={{
        clickable: true,
      }}
      // navigation={true}
    >
      <SwiperSlide className="swiper-slide">
        <DashboardSwiperContent
          img="/images/student3.jpg"
          title={school_info?.name}
          content={school_info?.motto}
        />
      </SwiperSlide>
      {eventList.map((event) => {
        return (
          <SwiperSlide className="swiper-slide" key={event?._id}>
            <DashboardSwiperContent
              img={event?.album}
              title={event?.title}
              content={event?.description}
              id={event?._id}
            />
          </SwiperSlide>
        );
      })}
    </Swiper>
  );
}

export default React.memo(DashboardSwiper);
